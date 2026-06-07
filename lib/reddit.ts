export interface RedditPost {
  id: string
  title: string
  selftext: string
  subreddit: string
  url: string
  score: number
  num_comments: number
  created_utc: number
  author: string
  permalink: string
}

export interface ScoredPost extends RedditPost {
  intentScore: number
  reason: string
  recommendedAction: 'draft_response' | 'monitor' | 'skip'
  draftedReply?: string
}

const SUBREDDITS = [
  'CustomerSuccess',
  'SaaS',
  'customer_service',
  'msp',
  'helpdesk',
  'Intercom',
  'startups',
]

const KEYWORDS = [
  'customer service',
  'customer support',
  'AI support',
  'Intercom alternative',
  'Zendesk alternative',
  'CS platform',
  'support tool',
  'helpdesk AI',
  'AI agent',
  'support automation',
  'ticket automation',
  'email automation support',
  'customer service AI',
  'evaluating',
  'recommendation',
  'switching from',
]

export async function fetchRedditPosts(): Promise<RedditPost[]> {
  const allPosts: RedditPost[] = []

  for (const subreddit of SUBREDDITS) {
    try {
      const res = await fetch(
        `https://www.reddit.com/r/${subreddit}/new.json?limit=25`,
        {
          headers: { 'User-Agent': 'TypewiseRadar/1.0' },
          next: { revalidate: 0 },
        }
      )
      if (!res.ok) continue
      const data = await res.json()
      const posts: RedditPost[] = data.data.children.map((c: { data: RedditPost }) => c.data)
      allPosts.push(...posts)
    } catch {
      console.error(`Failed to fetch r/${subreddit}`)
    }
  }

  // Also search Reddit for high-intent queries
  const searchQueries = [
    'AI customer service platform recommendation',
    'Intercom alternative AI',
    'Zendesk alternative',
  ]

  for (const q of searchQueries) {
    try {
      const res = await fetch(
        `https://www.reddit.com/search.json?q=${encodeURIComponent(q)}&sort=new&limit=10`,
        {
          headers: { 'User-Agent': 'TypewiseRadar/1.0' },
          next: { revalidate: 0 },
        }
      )
      if (!res.ok) continue
      const data = await res.json()
      const posts: RedditPost[] = data.data.children.map((c: { data: RedditPost }) => c.data)
      allPosts.push(...posts)
    } catch {
      console.error(`Failed search: ${q}`)
    }
  }

  // Deduplicate by id
  const seen = new Set<string>()
  const unique = allPosts.filter((p) => {
    if (seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })

  // Pre-filter: keep only posts with at least one keyword match
  return unique.filter((post) => {
    const text = `${post.title} ${post.selftext}`.toLowerCase()
    return KEYWORDS.some((kw) => text.includes(kw.toLowerCase()))
  })
}
