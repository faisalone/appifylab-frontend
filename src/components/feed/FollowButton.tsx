import { useState } from "react";

type FollowButtonProps = {
  userId: number;
  isFollowing: boolean;
  onFollow: (userId: number) => Promise<void>;
  onUnfollow: (userId: number) => Promise<void>;
  variant?: "fill" | "outline" | "text";
  size?: "sm" | "md" | "lg";
  className?: string;
};

export default function FollowButton({
  userId,
  isFollowing,
  onFollow,
  onUnfollow,
  variant = "outline",
  size = "md",
  className = "",
}: FollowButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading) {
      return;
    }

    setLoading(true);

    try {
      if (isFollowing) {
        await onUnfollow(userId);
      } else {
        await onFollow(userId);
      }
    } finally {
      setLoading(false);
    }
  };

  const stateClass = isFollowing ? "_follow_btn_following" : "_follow_btn_follow";

  return (
    <button
      type="button"
      className={`_follow_btn _follow_btn_${variant} _follow_btn_${size} ${stateClass} ${className}`.trim()}
      onClick={() => void handleClick()}
      disabled={loading}
    >
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}