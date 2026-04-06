import type { FormEvent, KeyboardEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPenToSquare,
  faCommentDots,
  faEllipsisVertical,
  faShare,
  faTrash,
  faThumbsUp,
} from "@fortawesome/free-solid-svg-icons";
import type { FeedComment, FeedPost } from "@/types/feed";
import { formatRelativeTime, resolveAvatar } from "@/lib/feed-utils";
import FollowButton from "@/components/feed/FollowButton";

type PostCardProps = {
  post: FeedPost;
  apiOrigin: string;
  currentUserAvatar: string;
  openPostMenuId: number | null;
  setOpenPostMenuId: React.Dispatch<React.SetStateAction<number | null>>;
  openReplyCommentId: number | null;
  setOpenReplyCommentId: React.Dispatch<React.SetStateAction<number | null>>;
  commentInputs: Record<number, string>;
  setCommentInputs: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  replyInputs: Record<number, string>;
  setReplyInputs: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  togglePostLike: (post: FeedPost) => Promise<void>;
  toggleCommentLike: (comment: FeedComment) => Promise<void>;
  sharePost: (post: FeedPost) => Promise<void>;
  currentUserId?: number;
  editPost: (post: FeedPost) => Promise<void>;
  deletePost: (post: FeedPost) => Promise<void>;
  submitComment: (event: FormEvent<HTMLFormElement>, postId: number) => Promise<void>;
  submitReply: (event: FormEvent<HTMLFormElement>, postId: number, parentCommentId: number) => Promise<void>;
  comments: FeedComment[];
  latestNewComment: FeedComment | null;
  commentsOpen: boolean;
  commentsLoading: boolean;
  previousCommentsCount: number;
  onToggleComments: (postId: number) => void;
  onViewPreviousComments: (postId: number) => Promise<void>;
  resolveMediaUrl: (path: string | null | undefined, apiOrigin: string) => string;
  visibilityLabel: (value: "public" | "private") => string;
  followedUserIds: Set<number>;
  onFollow: (userId: number) => Promise<void>;
  onUnfollow: (userId: number) => Promise<void>;
};

export default function PostCard({
  post,
  apiOrigin,
  currentUserAvatar,
  openPostMenuId,
  setOpenPostMenuId,
  openReplyCommentId,
  setOpenReplyCommentId,
  commentInputs,
  setCommentInputs,
  replyInputs,
  setReplyInputs,
  togglePostLike,
  toggleCommentLike,
  sharePost,
  currentUserId,
  editPost,
  deletePost,
  submitComment,
  submitReply,
  comments,
  latestNewComment,
  commentsOpen,
  commentsLoading,
  previousCommentsCount,
  onToggleComments,
  onViewPreviousComments,
  resolveMediaUrl,
  visibilityLabel,
  followedUserIds,
  onFollow,
  onUnfollow,
}: PostCardProps) {
  const previewLikers = post.liked_by.slice(0, 5);
  const remainingLikers = Math.max(0, post.likes_count - previewLikers.length);
  const canManagePost = currentUserId === post.author.id;
  const visibleComments = commentsOpen ? comments : latestNewComment ? [latestNewComment] : [];
  const hasEngagement = post.likes_count > 0 || post.comments_count > 0;
  const hasAnyComments = post.comments_count > 0 || Boolean(latestNewComment);
  const shouldShowCommentComposer = hasAnyComments || commentsOpen;
  const shouldShowPreviousComments = !commentsOpen && previousCommentsCount > 1;
  const shouldRenderCommentSection =
    shouldShowCommentComposer || shouldShowPreviousComments || (commentsOpen && (commentsLoading || visibleComments.length > 0));

  const submitOnEnter = (
    event: KeyboardEvent<HTMLTextAreaElement>,
    submit: () => void,
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
      <div className="_feed_inner_timeline_content _padd_r24 _padd_l24">
        <div className="_feed_inner_timeline_post_top">
          <div className="_feed_inner_timeline_post_box">
            <div className="_feed_inner_timeline_post_box_image">
              <img
                src={resolveAvatar(post.author.profile_image_url ?? null, apiOrigin)}
                alt={post.author.full_name}
                className="_post_img"
              />
            </div>
            <div className="_feed_inner_timeline_post_box_txt">
              <div className="_post_author_row">
                <h4 className="_feed_inner_timeline_post_box_title">{post.author.full_name}</h4>
                {!canManagePost && (
                  <FollowButton
                    userId={post.author.id}
                    isFollowing={followedUserIds.has(post.author.id)}
                    onFollow={onFollow}
                    onUnfollow={onUnfollow}
                    variant="text"
                    size="sm"
                    className="_post_follow_btn"
                  />
                )}
              </div>
              <p className="_feed_inner_timeline_post_box_para">
                {formatRelativeTime(post.created_at)} • {" "}
                <a href="#0" onClick={(event) => event.preventDefault()}>
                  {visibilityLabel(post.visibility)}
                </a>
              </p>
            </div>
          </div>

          {canManagePost ? (
            <div className="_feed_inner_timeline_post_box_dropdown">
              <div className="_feed_timeline_post_dropdown">
                <button
                  type="button"
                  className="_feed_timeline_post_dropdown_link"
                  onClick={() =>
                    setOpenPostMenuId((current) => (current === post.id ? null : post.id))
                  }
                >
                  <FontAwesomeIcon icon={faEllipsisVertical} />
                </button>
              </div>

              <div className={`_feed_timeline_dropdown _timeline_dropdown ${openPostMenuId === post.id ? "show" : ""}`}>
                <ul className="_feed_timeline_dropdown_list">
                  <li className="_feed_timeline_dropdown_item">
                    <button
                      type="button"
                      className="_feed_timeline_dropdown_link border-0 bg-transparent w-100 text-start"
                      onClick={() => {
                        void editPost(post);
                        setOpenPostMenuId(null);
                      }}
                    >
                      <span>
                        <FontAwesomeIcon icon={faPenToSquare} />
                      </span>
                      Edit
                    </button>
                  </li>
                  <li className="_feed_timeline_dropdown_item mb-0">
                    <button
                      type="button"
                      className="_feed_timeline_dropdown_link border-0 bg-transparent w-100 text-start"
                      onClick={() => {
                        void deletePost(post);
                        setOpenPostMenuId(null);
                      }}
                    >
                      <span>
                        <FontAwesomeIcon icon={faTrash} />
                      </span>
                      Delete
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          ) : null}
        </div>

        {post.body ? <h4 className="_feed_inner_timeline_post_title">-{post.body}</h4> : null}

        {post.image_url ? (
          <div className="_feed_inner_timeline_image">
            <img src={resolveMediaUrl(post.image_url, apiOrigin)} alt="Image" className="_time_img" />
          </div>
        ) : null}
      </div>

      {hasEngagement ? (
        <div className="_feed_inner_timeline_total_reacts _padd_r24 _padd_l24 _mar_b26">
          <div className="_feed_inner_timeline_total_reacts_image">
            {previewLikers.map((liker, index) => (
              <img
                key={`liker-${post.id}-${liker.id}`}
                src={resolveAvatar(liker.profile_image_url ?? null, apiOrigin)}
                alt={liker.full_name}
                className={index === 0 ? "_react_img1" : "_react_img"}
              />
            ))}
            {remainingLikers > 0 ? <p className="_feed_inner_timeline_total_reacts_para">{remainingLikers}+</p> : null}
          </div>
          <div className="_feed_inner_timeline_total_reacts_txt">
            <p className="_feed_inner_timeline_total_reacts_para1">
              <span>{post.comments_count}</span> Comment
            </p>
          </div>
        </div>
      ) : null}

      <div className="_feed_inner_timeline_reaction">
        <button
          type="button"
          className={`_feed_inner_timeline_reaction_emoji _feed_reaction ${post.liked_by_me ? "_feed_reaction_active" : ""}`}
          onClick={() => togglePostLike(post)}
        >
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <FontAwesomeIcon icon={faThumbsUp} />
              {post.liked_by_me ? "Unlike" : "Like"}
            </span>
          </span>
        </button>
        <button
          type="button"
          className="_feed_inner_timeline_reaction_comment _feed_reaction"
          onClick={() => onToggleComments(post.id)}
        >
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <FontAwesomeIcon icon={faCommentDots} />
              Comment
            </span>
          </span>
        </button>
        <button type="button" className="_feed_inner_timeline_reaction_share _feed_reaction" onClick={() => void sharePost(post)}>
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <FontAwesomeIcon icon={faShare} />
              Share
            </span>
          </span>
        </button>
      </div>

      {shouldShowCommentComposer ? (
        <div className="_feed_inner_timeline_cooment_area">
          <div className="_feed_inner_comment_box">
            <form className="_feed_inner_comment_box_form" onSubmit={(event) => submitComment(event, post.id)}>
              <div className="_feed_inner_comment_box_content">
                <div className="_feed_inner_comment_box_content_image">
                  <img
                    src={currentUserAvatar}
                    alt="Image"
                    className="_comment_img"
                    style={{ borderRadius: "999px", objectFit: "cover" }}
                  />
                </div>
                <div className="_feed_inner_comment_box_content_txt">
                  <textarea
                    className="form-control _comment_textarea"
                    placeholder="Write a comment"
                    value={commentInputs[post.id] ?? ""}
                    onChange={(event) =>
                      setCommentInputs((current) => ({
                        ...current,
                        [post.id]: event.target.value,
                      }))
                    }
                    onKeyDown={(event) =>
                      submitOnEnter(event, () => {
                        const form = event.currentTarget.form;
                        if (form) {
                          form.requestSubmit();
                        }
                      })
                    }
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {shouldRenderCommentSection ? (
        <div className="_timline_comment_main">
        {shouldShowPreviousComments ? (
          <div className="_previous_comment">
            <button
              type="button"
              className="_previous_comment_txt"
              disabled={commentsLoading}
              onClick={() => void onViewPreviousComments(post.id)}
            >
              {commentsLoading
                ? "Loading previous comments..."
                : `View ${previousCommentsCount} previous comment${previousCommentsCount === 1 ? "" : "s"}`}
            </button>
          </div>
        ) : null}

        {commentsOpen && commentsLoading && visibleComments.length === 0 ? (
          <div className="_previous_comment">
            <p className="_previous_comment_txt">Loading comments...</p>
          </div>
        ) : null}

        {visibleComments.map((comment) => (
          <div key={comment.id} className="_comment_main _mar_b24">
            <div className="_comment_image">
              <a href="#0" className="_comment_image_link" onClick={(event) => event.preventDefault()}>
                <img
                  src={resolveAvatar(comment.author.profile_image_url ?? null, apiOrigin)}
                  alt={comment.author.full_name}
                  className="_comment_img1"
                  style={{ borderRadius: "999px", objectFit: "cover" }}
                />
              </a>
            </div>

            <div className="_comment_area">
              <div className="_comment_details">
                <div className="_comment_details_top">
                  <div className="_comment_name">
                    <a href="#0" onClick={(event) => event.preventDefault()}>
                      <h4 className="_comment_name_title">{comment.author.full_name}</h4>
                    </a>
                  </div>
                </div>
                <div className="_comment_status">
                  <p className="_comment_status_text">
                    <span>{comment.body}</span>
                  </p>
                </div>
                <div className="_comment_reply">
                  <div className="_comment_reply_num">
                    <ul className="_comment_reply_list">
                      <li>
                        <button
                          type="button"
                          className="_notification_link border-0 bg-transparent p-0"
                          onClick={() => toggleCommentLike(comment)}
                        >
                          {comment.liked_by_me ? "Unlike" : "Like"}
                        </button>
                      </li>
                      <li className="_comment_reply_sep">•</li>
                      <li>
                        <button
                          type="button"
                          className="_notification_link border-0 bg-transparent p-0"
                          onClick={() =>
                            setOpenReplyCommentId((current) => (current === comment.id ? null : comment.id))
                          }
                        >
                          Reply
                        </button>
                      </li>
                      <li className="_comment_reply_sep">•</li>
                      <li style={{ whiteSpace: "nowrap" }}>
                        <span className="_time_link">{formatRelativeTime(comment.created_at)}</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {openReplyCommentId === comment.id ? (
                <div className="_feed_inner_comment_box _mar_t8">
                  <form className="_feed_inner_comment_box_form" onSubmit={(event) => submitReply(event, post.id, comment.id)}>
                    <div className="_feed_inner_comment_box_content">
                      <div className="_feed_inner_comment_box_content_image">
                        <img
                          src={currentUserAvatar}
                          alt="Image"
                          className="_comment_img"
                          style={{ borderRadius: "999px", objectFit: "cover" }}
                        />
                      </div>
                      <div className="_feed_inner_comment_box_content_txt">
                        <textarea
                          className="form-control _comment_textarea"
                          placeholder="Write a reply"
                          value={replyInputs[comment.id] ?? ""}
                          onChange={(event) =>
                            setReplyInputs((current) => ({
                              ...current,
                              [comment.id]: event.target.value,
                            }))
                          }
                          onKeyDown={(event) =>
                            submitOnEnter(event, () => {
                              const form = event.currentTarget.form;
                              if (form) {
                                form.requestSubmit();
                              }
                            })
                          }
                        />
                      </div>
                    </div>
                  </form>
                </div>
              ) : null}

              {(comment.replies ?? []).map((reply) => (
                <div key={reply.id} className="_comment_main _padd_l24 _mar_t8">
                  <div className="_comment_image">
                    <a href="#0" className="_comment_image_link" onClick={(event) => event.preventDefault()}>
                      <img
                        src={resolveAvatar(reply.author.profile_image_url ?? null, apiOrigin)}
                        alt={reply.author.full_name}
                        className="_comment_img1"
                        style={{ borderRadius: "999px", objectFit: "cover" }}
                      />
                    </a>
                  </div>
                  <div className="_comment_area">
                    <div className="_comment_details">
                      <div className="_comment_details_top">
                        <div className="_comment_name">
                          <a href="#0" onClick={(event) => event.preventDefault()}>
                            <h4 className="_comment_name_title">{reply.author.full_name}</h4>
                          </a>
                        </div>
                      </div>
                      <div className="_comment_status">
                        <p className="_comment_status_text">
                          <span>{reply.body}</span>
                        </p>
                      </div>
                      <div className="_comment_reply">
                        <div className="_comment_reply_num">
                          <ul className="_comment_reply_list">
                            <li>
                              <button
                                type="button"
                                className="_notification_link border-0 bg-transparent p-0"
                                onClick={() => toggleCommentLike(reply)}
                              >
                                {reply.liked_by_me ? "Unlike" : "Like"}
                              </button>
                            </li>
                            <li className="_comment_reply_sep">•</li>
                            <li style={{ whiteSpace: "nowrap" }}>
                              <span className="_time_link">{formatRelativeTime(reply.created_at)}</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      ) : null}
    </div>
  );
}