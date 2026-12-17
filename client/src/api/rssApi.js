export async function getRssArticles({ limit = 8 } = {}) {
    const response = await fetch(`/api/rss/articles?limit=${limit}`, {
        headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
        throw new Error('Không thể tải tin tức cập nhật.')
    }

    const data = await response.json()
    return data.items ?? []
}
