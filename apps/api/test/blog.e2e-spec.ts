import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface CatBody {
  id: string;
  slug: string;
}

interface PostBody {
  id: string;
  slug: string;
  status: string;
  isPinned: boolean;
}

interface PublicListBody {
  school: { name: string; slug: string };
  data: PostBody[];
  meta: { total: number };
}

const ALL_BLOG = [
  'blog.post.read',
  'blog.post.write',
  'blog.post.publish',
  'blog.category.manage',
] as const;

describe('blog module admin & public API (T10.2 & T10.3)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('supports admin CRUD, publish/archive, draft-only delete, RBAC, and public isolation', async () => {
    const schoolA = await createSchool({ name: 'SMK Blog A', modules: ['core', 'blog'] });
    const schoolB = await createSchool({ name: 'SMK Blog B', modules: ['core', 'blog'] });
    await getTestPrisma().school.update({
      where: { id: schoolA.id },
      data: { slug: 'smk-blog-a' },
    });

    const { cookie: adminA } = await signedIn([...ALL_BLOG], schoolA);
    const { cookie: writerA } = await signedIn(['blog.post.read', 'blog.post.write'], schoolA);
    const { cookie: adminB } = await signedIn([...ALL_BLOG], schoolB);

    const cat = (
      await api()
        .post('/api/blog/categories')
        .set('Cookie', adminA)
        .send({ name: 'Pengumuman Penting' })
        .expect(201)
    ).body as CatBody;
    expect(cat.slug).toBe('pengumuman-penting');

    await api()
      .post('/api/blog/categories')
      .set('Cookie', writerA)
      .send({ name: 'Lainnya' })
      .expect(403);

    await api()
      .post('/api/blog/posts')
      .set('Cookie', writerA)
      .send({
        title: 'XSS Test',
        content: 'Isi',
        coverImageUrl: 'javascript:alert(1)',
      })
      .expect(400);

    const post = (
      await api()
        .post('/api/blog/posts')
        .set('Cookie', writerA)
        .send({
          title: 'Pengumuman Libur Sekolah',
          categoryId: cat.id,
          excerpt: 'Libur semester ganjil',
          content: 'Sekolah libur mulai 21 Desember.',
          isPinned: true,
        })
        .expect(201)
    ).body as PostBody;
    expect(post.status).toBe('DRAFT');
    expect(post.slug).toBe('pengumuman-libur-sekolah');

    const pubBefore = (await api().get('/api/public/blog/smk-blog-a/posts').expect(200))
      .body as PublicListBody;
    expect(pubBefore.data).toHaveLength(0);
    await api().get(`/api/public/blog/smk-blog-a/posts/${post.slug}`).expect(404);

    await api().post(`/api/blog/posts/${post.id}/publish`).set('Cookie', writerA).expect(403);

    await api().post(`/api/blog/posts/${post.id}/publish`).set('Cookie', adminB).expect(404);

    const published = (
      await api().post(`/api/blog/posts/${post.id}/publish`).set('Cookie', adminA).expect(200)
    ).body as PostBody;
    expect(published.status).toBe('PUBLISHED');

    const pubAfter = (await api().get('/api/public/blog/smk-blog-a/posts').expect(200))
      .body as PublicListBody;
    expect(pubAfter.data).toHaveLength(1);
    expect(pubAfter.data[0].slug).toBe('pengumuman-libur-sekolah');
    await api().get(`/api/public/blog/smk-blog-a/posts/${post.slug}`).expect(200);

    await api().delete(`/api/blog/posts/${post.id}`).set('Cookie', adminA).expect(400);

    await api().post(`/api/blog/posts/${post.id}/archive`).set('Cookie', adminA).expect(200);
    const pubArchived = (await api().get('/api/public/blog/smk-blog-a/posts').expect(200))
      .body as PublicListBody;
    expect(pubArchived.data).toHaveLength(0);

    await api()
      .put('/api/blog/settings')
      .set('Cookie', writerA)
      .send({ tagline: 'Tidak boleh' })
      .expect(403);

    await api()
      .put('/api/blog/settings')
      .set('Cookie', adminA)
      .send({
        tagline: 'Sekolah Unggul',
        heroTitle: 'Selamat Datang di SMK Blog A',
        principalName: 'Drs. Budi Hartono',
        principalMessage: 'Selamat datang di portal resmi sekolah kami.',
        vision: 'Menjadi sekolah unggulan.',
        missions: ['Misi 1', 'Misi 2'],
        phone: '021-5551234',
      })
      .expect(200);

    await api()
      .put('/api/blog/settings')
      .set('Cookie', adminA)
      .send({ principalPhotoUrl: 'javascript:alert(1)' })
      .expect(400);

    await api()
      .put('/api/blog/settings')
      .set('Cookie', adminA)
      .send({ latitude: -6.2 })
      .expect(400);
    await api()
      .put('/api/blog/settings')
      .set('Cookie', adminA)
      .send({ latitude: -6.200001, longitude: 106.816666 })
      .expect(200);
    const located = await api().get('/api/public/blog/smk-blog-a/home').expect(200);
    expect(
      (located.body as { website: { latitude: number; longitude: number } }).website,
    ).toMatchObject({
      latitude: -6.200001,
      longitude: 106.816666,
    });

    const tinyPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489',
      'hex',
    );
    await api()
      .post('/api/blog/media')
      .set('Cookie', adminA)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', Buffer.from('<svg></svg>'), 'bad.svg')
      .expect(400);
    const mediaRes = await api()
      .post('/api/blog/media')
      .set('Cookie', adminA)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', tinyPng, 'slide.png')
      .expect(201);
    const mediaUrl = (mediaRes.body as { url: string }).url;
    expect(mediaUrl).toMatch(/^\/api\/public\/blog\/media\//);
    await api()
      .get(mediaUrl)
      .expect(200)
      .expect('content-type', /image\/png/);

    await api()
      .put('/api/blog/settings')
      .set('Cookie', adminA)
      .send({
        layoutPreset: 'bento',
        heroSlides: [{ imageUrl: mediaUrl, title: 'Gedung Sekolah' }],
        gallery: [{ imageUrl: mediaUrl, title: 'Fieldtrip', category: 'Kegiatan' }],
      })
      .expect(200);

    await api().post(`/api/blog/posts/${post.id}/publish`).set('Cookie', adminA).expect(200);

    const homeRes = await api().get('/api/public/blog/smk-blog-a/home').expect(200);
    const homeBody = homeRes.body as {
      school: { slug: string };
      website: {
        layoutPreset: string;
        principalName: string;
        missions: string[];
        heroSlides: { imageUrl: string; title: string }[];
        gallery: { title: string; category: string }[];
      };
      latestPosts: PostBody[];
    };
    expect(homeBody.school.slug).toBe('smk-blog-a');
    expect(homeBody.website.layoutPreset).toBe('bento');
    expect(homeBody.website.principalName).toBe('Drs. Budi Hartono');
    expect(homeBody.website.missions).toEqual(['Misi 1', 'Misi 2']);
    expect(homeBody.website.heroSlides).toHaveLength(1);
    expect(homeBody.website.gallery[0]).toMatchObject({ title: 'Fieldtrip', category: 'Kegiatan' });
    expect(homeBody.latestPosts).toHaveLength(1);

    await getTestPrisma().schoolModule.update({
      where: { schoolId_moduleKey: { schoolId: schoolA.id, moduleKey: 'blog' } },
      data: { enabled: false },
    });
    await api().get('/api/public/blog/smk-blog-a/posts').expect(404);
    await api().get('/api/public/blog/smk-blog-a/home').expect(404);
  });
});
