import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, mkdir, readdir } from 'fs/promises';
import { join } from 'path';
import { uid } from '@/lib/utils';

const projectsDir = () => join(process.cwd(), 'data', 'projects');

async function ensureDir() {
  await mkdir(projectsDir(), { recursive: true });
}

// GET /api/projects — list all
// GET /api/projects?id=xxx — load one
export async function GET(req: NextRequest) {
  await ensureDir();
  const id = req.nextUrl.searchParams.get('id');

  if (id) {
    try {
      const raw = await readFile(join(projectsDir(), `${id}.json`), 'utf-8');
      return NextResponse.json(JSON.parse(raw));
    } catch {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
  }

  // List all
  try {
    const files = await readdir(projectsDir());
    const projects = await Promise.all(
      files
        .filter((f) => f.endsWith('.json'))
        .map(async (f) => {
          try {
            const raw = await readFile(join(projectsDir(), f), 'utf-8');
            const data = JSON.parse(raw);
            return { id: data.id, name: data.name, updatedAt: data.updatedAt };
          } catch {
            return null;
          }
        })
    );
    return NextResponse.json(projects.filter(Boolean));
  } catch {
    return NextResponse.json([]);
  }
}

// POST /api/projects — save/create
export async function POST(req: NextRequest) {
  await ensureDir();
  try {
    const body = await req.json();
    const id = body.id || uid();
    const now = new Date().toISOString();
    const data = { ...body, id, createdAt: body.createdAt || now, updatedAt: now };
    await writeFile(join(projectsDir(), `${id}.json`), JSON.stringify(data, null, 2));
    return NextResponse.json({ id, updatedAt: data.updatedAt });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/projects?id=xxx
export async function DELETE(req: NextRequest) {
  await ensureDir();
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'No id' }, { status: 400 });
  try {
    const { unlink } = await import('fs/promises');
    await unlink(join(projectsDir(), `${id}.json`));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
