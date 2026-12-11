function hueFromName(name) {
    let hue = 0
    for (const char of name) hue = (hue * 31 + char.codePointAt(0)) % 360
    return hue
}

export default function Avatar({ name = '', size = 40, src }) {
    if (src) {
        return <img src={src} alt="" width={size} height={size} style={{ borderRadius: '50%', flex: '0 0 auto', objectFit: 'cover' }} />
    }
    const initial = Array.from(name.trim())[0]?.toLocaleUpperCase('vi') ?? '?'
    return (
        <span
            className="comment-avatar"
            style={{
                display: 'inline-flex',
                flex: '0 0 auto',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                color: '#fff',
                fontWeight: 700,
                lineHeight: 1,
                userSelect: 'none',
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
