import { useState } from 'react'
import Avatar from '../../components/comments/Avatar'
import { resizeImage, saveAvatar, useAvatar } from '../../utils/avatar'

export default function AvatarEditor({ user }) {
    const src = useAvatar(user.id)
    const [error, setError] = useState('')

    const onPick = async (event) => {
        const file = event.target.files[0]
        event.target.value = ''
        if (!file) return
        setError('')
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            return setError('Chỉ nhận ảnh JPG, PNG hoặc WEBP')
        }
        if (file.size > 5 * 1024 * 1024) return setError('Ảnh tối đa 5MB')
        try {
            saveAvatar(user.id, await resizeImage(file))
        } catch {
            setError('Không lưu được ảnh, vui lòng thử ảnh khác')
        }
    }

    return (
        <div className="profile__avatar">
            <Avatar name={user.name} src={src} size={104} />
            <label className="profile__avatar-btn">
                Đổi ảnh đại diện
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} />
            </label>
            {src && (
                <button type="button" className="profile__avatar-remove" onClick={() => saveAvatar(user.id, null)}>
                    Xóa ảnh
                </button>
            )}
            {error && <p role="alert">{error}</p>}
        </div>
    )
}
