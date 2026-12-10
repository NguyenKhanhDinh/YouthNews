import { useState } from 'react'
import { formatRelativeTime } from '../../utils/time'
import Avatar from './Avatar'
import CommentForm from './CommentForm'
import ThumbIcon from './ThumbIcon'

export default function CommentItem({
                                        comment,
                                        replies = [],
                                        isReply = false,
                                        user,
                                        now,
                                        expanded = false,
                                        replyTargetId,
                                        onToggleReplies,
                                        onReplyClick,
                                        onSubmitReply,
                                        onCancelReply,
                                        onLike,
                                        onDelete,
                                    }) {
    const [confirmingDelete, setConfirmingDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)

    const replyCount = replies.length
    const isReplying = replyTargetId === comment.id
    const createdDate = new Date(comment.createdAt)

    const handleDelete = async () => {
        setDeleting(true)
        try {
            await onDelete(comment.id)
        } finally {
            setDeleting(false)
            setConfirmingDelete(false)
        }
    }

    return (
        <li className={`comment${isReply ? ' comment--reply' : ''}`} id={`binh-luan-${comment.id}`}>
            <Avatar name={comment.author.name} size={isReply ? 32 : 40} />
            <div className="comment__main">
                <div className="comment__bubble">
                    <span className="comment__author">
                        {comment.author.name}
                        {comment.isMine && <span className="comment__badge">Bạn</span>}
                    </span>
                    <p className="comment__content">
                        {comment.replyTo && (
                            <span className="comment__mention">@{comment.replyTo.name} </span>
                        )}
                        {comment.content}
                    </p>
                </div>

                <div className="comment__actions">
                    <button
                        type="button"
                        className={`comment__action comment__like${comment.likedByMe ? ' is-active' : ''}`}
                        aria-pressed={comment.likedByMe}
                        aria-label={`Thích bình luận của ${comment.author.name}`}
                        onClick={() => onLike(comment.id)}
                    >
                        <ThumbIcon filled={comment.likedByMe} size={14} />
                        Thích
                        {comment.likeCount > 0 && (
                            <span className="comment__like-count" aria-label={`${comment.likeCount} lượt thích`}>
                                {comment.likeCount}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        className="comment__action"
                        aria-expanded={isReplying}
                        onClick={() => onReplyClick(comment.id)}
                    >
                        Phản hồi
                    </button>
                    <time
                        className="comment__time"
                        dateTime={comment.createdAt}
                        title={createdDate.toLocaleString('vi-VN')}
                    >
                        {formatRelativeTime(comment.createdAt, now)}
                    </time>
                    {comment.isMine && !confirmingDelete && (
                        <button
                            type="button"
                            className="comment__action comment__action--danger"
                            onClick={() => setConfirmingDelete(true)}
                        >
                            Xóa
                        </button>
                    )}
                </div>

                {confirmingDelete && (
                    <div className="comment__confirm" role="alertdialog" aria-label="Xác nhận xóa bình luận">
                        <span>
                            {replyCount > 0
                                ? `Xóa bình luận này và ${replyCount} phản hồi?`
                                : 'Xóa bình luận này?'}
                        </span>
                        <button
                            type="button"
                            className="comment__action comment__action--danger"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? 'Đang xóa…' : 'Xóa'}
                        </button>
                        <button
                            type="button"
                            className="comment__action"
                            onClick={() => setConfirmingDelete(false)}
                            disabled={deleting}
                        >
                            Hủy
                        </button>
                    </div>
                )}

                {isReplying && (
                    <CommentForm
                        user={user}
                        compact
                        autoFocus
                        label={`Phản hồi ${comment.author.name}`}
                        placeholder={`Phản hồi ${comment.author.name}…`}
                        submitLabel="Gửi phản hồi"
                        onSubmit={(content) => onSubmitReply(content, comment.id)}
                        onCancel={onCancelReply}
                    />
                )}

                {!isReply && replyCount > 0 && (
                    <button
                        type="button"
                        className="comment__toggle-replies"
                        aria-expanded={expanded}
                        onClick={() => onToggleReplies(comment.id)}
                    >
                        {expanded ? 'Ẩn phản hồi' : `Xem ${replyCount} phản hồi`}
                    </button>
                )}

                {!isReply && expanded && replyCount > 0 && (
                    <ul className="comment__replies">
                        {replies.map((reply) => (
                            <CommentItem
                                key={reply.id}
                                comment={reply}
                                isReply
                                user={user}
                                now={now}
                                replyTargetId={replyTargetId}
                                onReplyClick={onReplyClick}
                                onSubmitReply={onSubmitReply}
                                onCancelReply={onCancelReply}
                                onLike={onLike}
                                onDelete={onDelete}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </li>
    )
}
