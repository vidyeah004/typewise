import { NextResponse } from 'next/server'
import { fetchRedditPosts } from '@/lib/reddit'
import { scorePost } from '@/lib/groq'

export const maxDuration = 60

export async function GET() {
  try {
    const posts = await fetchRedditPosts()

    // Score all posts concurrently (Groq is fast)
    const scored = await Promise.all(posts.map((p) => scorePost(p)))

    // Sort by intent score desc
    scored.sort((a, b) => b.intentScore - a.intentScore)

    return NextResponse.json({ posts: scored, total: scored.length })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Scan failed' }, { status: 500 })
  }
}
