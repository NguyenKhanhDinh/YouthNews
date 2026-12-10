function hueFromName(name) {
    let hue = 0
    for (const char of name) hue = (hue * 31 + char.codePointAt(0)) % 360
    return hue
}

export default function Avatar({ name = '', size = 40 }) {
    const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?'
    return (
        <span
            className="comment-avatar"
            style={{
                width: size,
                height: size,
                fontSize: Math.round(size * 0.42),
                backgroundColor: `hsl(${hueFromName(name)} 45% 36%)`,
            }}
            aria-hidden="true"
        >
            {initial}
        </span>
    )
}
