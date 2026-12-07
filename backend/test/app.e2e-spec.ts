import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

interface AuthPayloadResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    password?: string;
  };
}

describe('Auth & App (e2e)', () => {
  let app: INestApplication<App>;
  let mongod: MongoMemoryServer;
  let connection: Connection;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const mongoUri = mongod.getUri();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue(
        new ConfigService({
          NODE_ENV: 'test',
          MONGODB_URI: mongoUri,
          JWT_SECRET: 'e2e-test-jwt-secret-at-least-32-chars',
          JWT_EXPIRES_IN: '1h',
          CORS_ORIGIN: 'http://localhost:5173',
        }),
      )
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = moduleFixture.get<Connection>(getConnectionToken());
    await Promise.all(
      Object.values(connection.models).map((model) => model.init()),
    );
  }, 60000);

  afterEach(async () => {
    if (connection?.collections) {
      await Promise.all(
        Object.values(connection.collections).map((collection) =>
          collection.deleteMany({}),
        ),
      );
    }
  });

  afterAll(async () => {
    await app?.close();
    await mongod?.stop();
  });

  it('GET /health returns service status and CORS header', async () => {
    const res = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://localhost:5173')
      .expect(200);

    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect((res.body as { status: string }).status).toBe('ok');
  });

  describe('POST /auth/signup', () => {
    it('creates a user, returns accessToken + safe user, and enforces unique email', async () => {
      const signupRes = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: '  Jane Doe  ',
          email: '  Jane@Example.COM ',
          password: 'StrongP@ss1',
        })
        .expect(201);

      const body = signupRes.body as AuthPayloadResponse;
      expect(typeof body.accessToken).toBe('string');
      expect(body.accessToken.length).toBeGreaterThan(20);
      expect(body.user).toEqual({
        id: expect.any(String) as string,
        name: 'Jane Doe',
        email: 'jane@example.com',
      });
      expect(body.user.password).toBeUndefined();

      // Duplicate email (even with different casing) returns 409 Conflict
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: 'Another User',
          email: 'JANE@example.com',
          password: 'StrongP@ss1',
        })
        .expect(409);
    });

    it('rejects weak passwords, short trimmed names, invalid emails, and extra fields', async () => {
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: '  ab  ',
          email: 'not-an-email',
          password: 'short',
          role: 'admin',
        })
        .expect(400);

      // Missing special character
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password123',
        })
        .expect(400);

      // Missing number
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password!@#',
        })
        .expect(400);

      // Missing letter
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: '12345678!@#',
        })
        .expect(400);
    });
  });

  describe('POST /auth/signin & GET /auth/me', () => {
    it('authenticates valid credentials, blocks invalid ones generically, and protects /auth/me', async () => {
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          name: 'John Smith',
          email: 'john@example.com',
          password: 'MySecret9!',
        })
        .expect(201);

      const signinRes = await request(app.getHttpServer())
        .post('/auth/signin')
        .send({
          email: '  JOHN@example.com ',
          password: 'MySecret9!',
        })
        .expect(200);

      const signinBody = signinRes.body as AuthPayloadResponse;
      expect(typeof signinBody.accessToken).toBe('string');
      expect(signinBody.user).toEqual({
        id: expect.any(String) as string,
        name: 'John Smith',
        email: 'john@example.com',
      });
      expect(signinBody.user.password).toBeUndefined();

      // Wrong password vs unknown email must produce identical generic 401 message
      const wrongPassRes = await request(app.getHttpServer())
        .post('/auth/signin')
        .send({ email: 'john@example.com', password: 'WrongPassword1!' })
        .expect(401);

      const unknownEmailRes = await request(app.getHttpServer())
        .post('/auth/signin')
        .send({ email: 'nobody@example.com', password: 'WrongPassword1!' })
        .expect(401);

      expect((wrongPassRes.body as { message: string }).message).toBe(
        'Invalid email or password',
      );
      expect((unknownEmailRes.body as { message: string }).message).toBe(
        'Invalid email or password',
      );

      // Protected /auth/me requires valid JWT
      await request(app.getHttpServer()).get('/auth/me').expect(401);
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);

      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${signinBody.accessToken}`)
        .expect(200);

      expect(meRes.body).toEqual(signinBody.user);
    });
  });
});
