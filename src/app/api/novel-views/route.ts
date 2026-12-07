import { NextRequest, NextResponse } from 'next/server';
import { cms } from '@/lib/content';
import { newVisitor, validVisitor, visitorCookie } from '@/lib/novel-view-identity';
import { recordView } from '@/lib/novel-views';
import { clientKey, takeToken } from '@/lib/rate-limit';

// 阅读量是同源页面的软统计：单一来源每分钟最多 60 次记录，每天最多领取 200 个新访客标识，
// 清除 Cookie 反复刷新无法无限累加。
const requestLimit = { count: 60, window: 60_000 };
// 上限留给学校、公司和手机运营商共用出口 IP 的真实新读者；只影响计数，不影响阅读。
const visitorLimit = { count: 200, window: 86_400_000 };
const tooMany = () =>
  new NextResponse(null, { status: 429, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: NextRequest) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !sameOrigin(request))
    return new NextResponse(null, { status: 403 });
  const client = clientKey(request.headers);
  if (!takeToken(`views:${client}`, requestLimit.count, requestLimit.window)) return tooMany();
  let body;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (
    !body ||
    typeof body.book !== 'string' ||
    !/^n-[a-z0-9]+$/.test(body.book) ||
    (body.chapter !== undefined &&
      (typeof body.chapter !== 'string' || !/^c-[a-z0-9]+$/.test(body.chapter)))
  )
    return new NextResponse(null, { status: 400 });
  const payload = await cms();
  const books = await payload.find({
    collection: 'novels',
    where: { slug: { equals: body.book } },
    overrideAccess: false,
    depth: 0,
    limit: 1,
  });
  const book = books.docs[0];
  if (!book) return new NextResponse(null, { status: 404 });
  const targets = [`novel:${book.id}`];
  if (body.chapter) {
    const chapters = await payload.find({
      collection: 'chapters',
      where: { and: [{ novel: { equals: book.id } }, { slug: { equals: body.chapter } }] },
      overrideAccess: false,
      depth: 0,
      limit: 1,
    });
    if (!chapters.docs[0]) return new NextResponse(null, { status: 404 });
    targets.push(`chapter:${chapters.docs[0].id}`);
  }
  const secret = payload.secret;
  const visitor = request.cookies.get(visitorCookie)?.value;
  if (!validVisitor(visitor, secret)) {
    if (!takeToken(`visitor:${client}`, visitorLimit.count, visitorLimit.window)) return tooMany();
    const response = NextResponse.json(
      { retry: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    response.cookies.set(visitorCookie, newVisitor(secret), {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      path: '/',
      maxAge: 31536000,
    });
    return response;
  }
  const counts = await recordView(payload, visitor, targets);
  return NextResponse.json(
    { views: counts[targets.at(-1)!] ?? 0 },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

function sameOrigin(request: NextRequest) {
  try {
    const origin = new URL(request.headers.get('origin') || '');
    return (
      ['https:', 'http:'].includes(origin.protocol) && origin.host === request.headers.get('host')
    );
  } catch {
    return false;
  }
}
