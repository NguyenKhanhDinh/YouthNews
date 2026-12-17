import { decodeEntities } from './text.mjs'

export function blocks(xml, tag) {
    return [...String(xml).matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))].map((m) => m[1])
}

export function tagValue(block, name) {
    const match = String(block).match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
    if (!match) return null
    const value = match[1].trim()
    const cdata = value.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
    return cdata ? cdata[1] : decodeEntities(value)
}

export function attrValue(block, tag, attr) {
    const match = String(block).match(new RegExp(`<${tag}\\b[^>]*\\b${attr}\\s*=\\s*["']([^"']+)["']`, 'i'))
    return match ? decodeEntities(match[1]) : null
}
