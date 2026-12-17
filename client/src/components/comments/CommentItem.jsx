import { useId, useState } from 'react'
import { COMMENT_REPORT_REASONS, MAX_REPORT_DETAILS } from '../../api'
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
                                        onReport,
                                    }) {
    const [confirmingDelete, setConfirmingDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [reportOpen, setReportOpen] = useState(false)
    const [reportReason, setReportReason] = useState(COMMENT_REPORT_REASONS[0].value)
    const [reportDetails, setReportDetails] = useState('')
    const [reportError, setReportError] = useState('')
    const [reporting, setReporting] = useState(false)
    const [submittedReport, setSubmittedReport] = useState(false)
    const reportId = useId()

    const replyCount = replies.length
    const isReplying = replyTargetId === comment.id
    const createdDate = new Date(comment.createdAt)
    const hasReported = comment.reportedByMe || submittedReport

    const handleDelete = async () => {
        setDeleting(true)
        try {
            await onDelete(comment.id)
        } finally {
            setDeleting(false)
            setConfirmingDelete(false)
        }
    }

    const handleReport = async (event) => {
        event.preventDefault()
        if (reporting || hasReported) return
        setReporting(true)
        setReportError('')
        try {
            await onReport(comment.id, { reason: reportReason, details: reportDetails })
            setSubmittedReport(true)
            setReportOpen(false)
            setReportDetails('')
        } catch (error) {
            setReportError(error.message || 'Không thể gửi báo cáo. Vui lòng thử lại.')
        } finally {
            setReporting(false)
        }
    }

    return (
        <li className={`comment${isReply ? ' comment--reply' : ''}`} id={`binh-luan-${comment.id}`}>
            <Avatar name={comment.author.name} size={isReply ? 32 : 40} />
            <div className="comment__main">
                <div className={`comment__bubble${comment.flagged ? ' comment__bubble--flagged' : ''}`}>
                   <span className="comment__author">
    {comment.author.name}
</span>
                    <p className="comment__content">
                        {comment.replyTo && (
                            <span className="comment__mention">@{comment.replyTo.name} </span>
                        )}
                        {comment.content}
                    </p>
                </div>

                {comment.flagged && (
                    <p className="comment__flag-note" role="status">
                        Bình luận của bạn chứa nội dung không phù hợp.
                    </p>
                )}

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
                    {!comment.isMine && (
                        <button
                            type="button"
                            className="comment__action"
                            aria-expanded={reportOpen}
                            aria-controls={`${reportId}-form`}
                            disabled={hasReported}
                            onClick={() => {
                                setReportOpen((open) => !open)
                                setReportError('')
                            }}
                        >
                            {hasReported ? 'Đã báo cáo' : 'Báo cáo'}
                        </button>
                    )}
                </div>

                {reportOpen && !hasReported && (
                    <form className="comment__report" id={`${reportId}-form`} onSubmit={handleReport}>
                        <label htmlFor={`${reportId}-reason`}>Lý do báo cáo</label>
                        <select
                            id={`${reportId}-reason`}
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value)}
                            disabled={reporting}
                        >
                            {COMMENT_REPORT_REASONS.map((reason) => (
                                <option key={reason.value} value={reason.value}>{reason.label}</option>
                            ))}
                        </select>
                        <label htmlFor={`${reportId}-details`}>Thông tin bổ sung (không bắt buộc)</label>
                        <textarea
                            id={`${reportId}-details`}
                            value={reportDetails}
                            maxLength={MAX_REPORT_DETAILS}
                            rows={3}
                            placeholder="Cho chúng tôi biết thêm..."
                            onChange={(event) => setReportDetails(event.target.value)}
                            disabled={reporting}
                        />
                        {reportError && <p className="comment__report-error" role="alert">{reportError}</p>}
                        <div className="comment__report-actions">
                            <button
                                type="button"
                                className="comment__action"
                                onClick={() => setReportOpen(false)}
                                disabled={reporting}
                            >
                                Hủy
                            </button>
                            <button type="submit" className="comment__report-submit" disabled={reporting}>
                                {reporting ? 'Đang gửi…' : 'Gửi báo cáo'}
                            </button>
                        </div>
                    </form>
                )}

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
                                onReport={onReport}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </li>
    )
}
