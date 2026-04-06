"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api, getApiOrigin } from "@/lib/api";
import { formatRelativeTime, resolveAvatar, toTimestamp } from "@/lib/feed-utils";
import LeftSidebar from "@/components/feed/LeftSidebar";
import PostCard from "@/components/feed/PostCard";
import RightSidebar from "@/components/feed/RightSidebar";
import Navbar from "@/components/feed/Navbar";
import Composer, { type ComposerPayload } from "@/components/feed/Composer";
import Confirm from "@/components/common/Confirm";
import type { FeedUser, FeedComment, FeedPost, FeedPerson, FeedNotification } from "@/types/feed";

function extractApiError(error: unknown): string {
  const fallback = "Something went wrong. Please try again.";

  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: unknown }).response === "object" &&
    (error as { response?: { data?: { message?: string } } }).response?.data?.message
  ) {
    return (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback;
  }

  return fallback;
}

function truncateText(value: string, maxLength: number): string {
  const normalized = value.trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 3)}...`;
}

function resolveMediaUrl(path: string | null | undefined, apiOrigin: string): string {
  if (!path) {
    return "";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  if (path.startsWith("/assets/")) {
    return path;
  }

  return `${apiOrigin}${path}`;
}

function visibilityLabel(value: "public" | "private"): string {
  return value === "public" ? "Public" : "Private";
}

function collectPeople(posts: FeedPost[], viewerId: number | undefined): FeedPerson[] {
  const byId = new Map<number, FeedPerson>();

  const registerPerson = (
    candidate: FeedUser | undefined,
    activityAt: string | null | undefined,
    snippet: string | null | undefined,
  ) => {
    if (!candidate) {
      return;
    }

    if (viewerId && candidate.id === viewerId) {
      return;
    }

    const incomingTime = toTimestamp(activityAt);
    const incomingSnippet = snippet?.trim() ? truncateText(snippet, 48) : `@${candidate.username}`;
    const existing = byId.get(candidate.id);

    if (!existing) {
      byId.set(candidate.id, {
        user: candidate,
        latestActivityAt: activityAt ?? null,
        latestSnippet: incomingSnippet,
      });
      return;
    }

    const currentTime = toTimestamp(existing.latestActivityAt);

    if (incomingTime > currentTime) {
      existing.latestActivityAt = activityAt ?? existing.latestActivityAt;
      existing.latestSnippet = incomingSnippet;
    }
  };

  posts.forEach((post) => {
    registerPerson(post.author, post.created_at, post.body);

    post.liked_by.forEach((likedUser) => {
      registerPerson(likedUser, post.created_at, post.body);
    });

    post.comments.forEach((comment) => {
      registerPerson(comment.author, comment.created_at, comment.body);

      comment.liked_by.forEach((likedUser) => {
        registerPerson(likedUser, comment.created_at, comment.body);
      });

      (comment.replies ?? []).forEach((reply) => {
        registerPerson(reply.author, reply.created_at, reply.body);

        reply.liked_by.forEach((likedUser) => {
          registerPerson(likedUser, reply.created_at, reply.body);
        });
      });
    });
  });

  return Array.from(byId.values()).sort(
    (left, right) => toTimestamp(right.latestActivityAt) - toTimestamp(left.latestActivityAt),
  );
}

export default function FeedPage() {
  const router = useRouter();
  const { loading: authLoading, isAuthenticated, user, logout, authorizedRequest } = useAuth();

  const apiOrigin = useMemo(() => getApiOrigin(), []);

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [posting, setPosting] = useState(false);
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [savingEditedPost, setSavingEditedPost] = useState(false);
  const [deletingPost, setDeletingPost] = useState<FeedPost | null>(null);
  const [deletingPostBusy, setDeletingPostBusy] = useState(false);

  const [feedSearch, setFeedSearch] = useState("");
  const [friendSearch, setFriendSearch] = useState("");

  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
  const [replyInputs, setReplyInputs] = useState<Record<number, string>>({});
  const [openReplyCommentId, setOpenReplyCommentId] = useState<number | null>(null);

  const [openPostMenuId, setOpenPostMenuId] = useState<number | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [followedUserIds, setFollowedUserIds] = useState<Set<number>>(new Set());
  const [followedUsers, setFollowedUsers] = useState<FeedUser[]>([]);
  const [ignoredUserIds, setIgnoredUserIds] = useState<Set<number>>(new Set());
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(new Set());
  const [commentsByPostId, setCommentsByPostId] = useState<Record<number, FeedComment[]>>({});
  const [commentsLoadingByPostId, setCommentsLoadingByPostId] = useState<Record<number, boolean>>({});
  const [openCommentsPostIds, setOpenCommentsPostIds] = useState<Set<number>>(new Set());
  const [latestNewCommentByPostId, setLatestNewCommentByPostId] = useState<Record<number, FeedComment | null>>({});


  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (openPostMenuId === null) {
      return undefined;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (!target.closest("._feed_inner_timeline_post_box_dropdown")) {
        setOpenPostMenuId(null);
      }
    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, [openPostMenuId]);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    setActionError(null);

    try {
      const response = await authorizedRequest(() =>
        api.get<{ data: FeedPost[] }>("/posts", {
          params: { per_page: 50 },
        }),
      );

      setPosts(response.data.data ?? []);
    } catch (error) {
      setActionError(extractApiError(error));
    } finally {
      setLoadingPosts(false);
    }
  }, [authorizedRequest]);

  const loadFollowedUsers = useCallback(async () => {
    try {
      const response = await authorizedRequest(() => api.get<{ data: FeedUser[] }>("/users/following"));
      const users = response.data.data ?? [];

      setFollowedUsers(users);
      setFollowedUserIds(new Set(users.map((followedUser) => followedUser.id)));
    } catch (error) {
      setActionError(extractApiError(error));
    }
  }, [authorizedRequest]);

  const loadPostComments = useCallback(
    async (postId: number, excludeCommentId?: number) => {
      setCommentsLoadingByPostId((current) => ({
        ...current,
        [postId]: true,
      }));

      try {
        const response = await authorizedRequest(() =>
          api.get<{ data: FeedComment[] }>(`/posts/${postId}/comments`, {
            params: {
              per_page: 30,
              ...(excludeCommentId ? { exclude_comment_id: excludeCommentId } : {}),
            },
          }),
        );

        setCommentsByPostId((current) => ({
          ...current,
          [postId]: response.data.data ?? [],
        }));
      } catch (error) {
        setActionError(extractApiError(error));
      } finally {
        setCommentsLoadingByPostId((current) => ({
          ...current,
          [postId]: false,
        }));
      }
    },
    [authorizedRequest],
  );

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      void loadPosts();
      void loadFollowedUsers();
    }
  }, [authLoading, isAuthenticated, loadPosts, loadFollowedUsers]);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const handleCreatePost = async ({ body, visibility, imageFile }: ComposerPayload) => {
    setPosting(true);
    setActionError(null);

    const formData = new FormData();
    formData.append("body", body);
    formData.append("visibility", visibility);

    if (imageFile) {
      formData.append("image", imageFile);
    }

    try {
      await authorizedRequest(() =>
        api.post("/posts", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }),
      );
      await loadPosts();
      return true;
    } catch (error) {
      setActionError(extractApiError(error));
      return false;
    } finally {
      setPosting(false);
    }
  };

  const togglePostLike = async (post: FeedPost) => {
    setActionError(null);

    try {
      if (post.liked_by_me) {
        await authorizedRequest(() => api.delete(`/posts/${post.id}/like`));
      } else {
        await authorizedRequest(() => api.post(`/posts/${post.id}/like`));
      }

      await loadPosts();
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const submitComment = async (event: FormEvent<HTMLFormElement>, postId: number) => {
    event.preventDefault();

    const body = (commentInputs[postId] ?? "").trim();

    if (!body) {
      return;
    }

    setActionError(null);

    try {
      const response = await authorizedRequest(() =>
        api.post(`/posts/${postId}/comments`, {
          body,
        }),
      );

      const createdComment = (response.data as { data?: FeedComment }).data ?? null;

      setCommentInputs((current) => ({
        ...current,
        [postId]: "",
      }));

      if (createdComment) {
        setLatestNewCommentByPostId((current) => ({
          ...current,
          [postId]: createdComment,
        }));
      }

      setOpenCommentsPostIds((current) => {
        const next = new Set(current);
        next.delete(postId);
        return next;
      });

      setCommentsByPostId((current) => ({
        ...current,
        [postId]: [],
      }));

      setPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments_count: post.comments_count + 1,
              }
            : post,
        ),
      );
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const submitReply = async (event: FormEvent<HTMLFormElement>, postId: number, commentId: number) => {
    event.preventDefault();

    const body = (replyInputs[commentId] ?? "").trim();

    if (!body) {
      return;
    }

    setActionError(null);

    try {
      const response = await authorizedRequest(() =>
        api.post(`/comments/${commentId}/replies`, {
          body,
        }),
      );

      const createdReply = (response.data as { data?: FeedComment }).data ?? null;

      setReplyInputs((current) => ({
        ...current,
        [commentId]: "",
      }));

      setOpenReplyCommentId(null);

      if (createdReply) {
        setCommentsByPostId((current) => {
          const currentComments = current[postId];

          if (!currentComments || currentComments.length === 0) {
            return current;
          }

          return {
            ...current,
            [postId]: currentComments.map((comment) =>
              comment.id === commentId
                ? {
                    ...comment,
                    replies: [createdReply, ...(comment.replies ?? [])],
                  }
                : comment,
            ),
          };
        });

        setLatestNewCommentByPostId((current) => {
          const latestComment = current[postId];

          if (!latestComment || latestComment.id !== commentId) {
            return current;
          }

          return {
            ...current,
            [postId]: {
              ...latestComment,
              replies: [createdReply, ...(latestComment.replies ?? [])],
            },
          };
        });
      }
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const toggleCommentLike = async (comment: FeedComment) => {
    setActionError(null);

    try {
      if (comment.liked_by_me) {
        await authorizedRequest(() => api.delete(`/comments/${comment.id}/like`));
      } else {
        await authorizedRequest(() => api.post(`/comments/${comment.id}/like`));
      }

      const postId = comment.post_id;

      if (openCommentsPostIds.has(postId)) {
        await loadPostComments(postId, latestNewCommentByPostId[postId]?.id);
      } else {
        setLatestNewCommentByPostId((current) => {
          const latestComment = current[postId];

          if (!latestComment || latestComment.id !== comment.id) {
            return current;
          }

          return {
            ...current,
            [postId]: {
              ...latestComment,
              liked_by_me: !latestComment.liked_by_me,
              likes_count: latestComment.liked_by_me
                ? Math.max(0, latestComment.likes_count - 1)
                : latestComment.likes_count + 1,
            },
          };
        });
      }
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const sharePost = async (post: FeedPost) => {
    const postUrl = typeof window !== "undefined" ? `${window.location.origin}/feed?post=${post.id}` : "";
    const browserNavigator = typeof window !== "undefined" ? window.navigator : undefined;

    try {
      if (browserNavigator?.share) {
        await browserNavigator.share({
          title: `${post.author.full_name}'s post`,
          text: post.body ?? "Check out this post",
          url: postUrl,
        });
      } else if (browserNavigator?.clipboard) {
        await browserNavigator.clipboard.writeText(postUrl);
      }
    } catch (error) {
      // Silently ignore errors from share API
    }
  };

  const editPost = async (post: FeedPost) => {
    setEditingPost(post);
  };

  const submitEditedPost = async ({ body, visibility, imageFile, removeExistingImage }: ComposerPayload) => {
    if (!editingPost) {
      return false;
    }

    setSavingEditedPost(true);
    setActionError(null);

    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("body", body);
    formData.append("visibility", visibility);

    if (imageFile) {
      formData.append("image", imageFile);
    }

    if (removeExistingImage) {
      formData.append("remove_image", "1");
    }

    try {
      await authorizedRequest(() =>
        api.post(`/posts/${editingPost.id}`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }),
      );

      setEditingPost(null);
      await loadPosts();
      return true;
    } catch (error) {
      setActionError(extractApiError(error));
      return false;
    } finally {
      setSavingEditedPost(false);
    }
  };

  const deletePost = async (post: FeedPost) => {
    setDeletingPost(post);
  };

  const confirmDeletePost = async () => {
    if (!deletingPost) {
      return;
    }

    setDeletingPostBusy(true);
    setActionError(null);

    try {
      await authorizedRequest(() => api.delete(`/posts/${deletingPost.id}`));
      setDeletingPost(null);
      await loadPosts();
    } catch (error) {
      setActionError(extractApiError(error));
    } finally {
      setDeletingPostBusy(false);
    }
  };

  const followUser = async (userId: number) => {
    setActionError(null);

    try {
      await authorizedRequest(() => api.post(`/users/${userId}/follow`));
      await loadFollowedUsers();
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const unfollowUser = async (userId: number) => {
    setActionError(null);

    try {
      await authorizedRequest(() => api.delete(`/users/${userId}/follow`));
      await loadFollowedUsers();
    } catch (error) {
      setActionError(extractApiError(error));
    }
  };

  const ignoreUser = (userId: number) => {
    setIgnoredUserIds((current) => new Set([...current, userId]));
  };

  const togglePostComments = (postId: number) => {
    const targetPost = posts.find((post) => post.id === postId);
    const totalComments = targetPost?.comments_count ?? 0;

    setOpenCommentsPostIds((current) => {
      const next = new Set(current);

      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);

        if (totalComments > 0) {
          void loadPostComments(postId, latestNewCommentByPostId[postId]?.id);
        }
      }

      return next;
    });
  };

  const loadPreviousCommentsForPost = async (postId: number) => {
    const targetPost = posts.find((post) => post.id === postId);
    const totalComments = targetPost?.comments_count ?? 0;

    if (totalComments <= 1) {
      return;
    }

    setOpenCommentsPostIds((current) => new Set([...current, postId]));
    await loadPostComments(postId, latestNewCommentByPostId[postId]?.id);
  };

  const people = useMemo(() => collectPeople(posts, user?.id), [posts, user?.id]);
  const peopleById = useMemo(() => new Map(people.map((person) => [person.user.id, person])), [people]);
  const suggestedPeople = useMemo(() => people.slice(0, 3), [people]);
  const youMightLike = useMemo(() => {
    for (const person of people) {
      if (!ignoredUserIds.has(person.user.id) && !followedUserIds.has(person.user.id)) {
        return person;
      }
    }
    return null;
  }, [people, ignoredUserIds, followedUserIds]);

  const notifications = useMemo<FeedNotification[]>(() => {
    const list: FeedNotification[] = [];

    posts.slice(0, 10).forEach((post) => {
      list.push({
        id: `post-${post.id}`,
        actor: post.author,
        message: post.body ? "posted in your timeline." : "shared a photo in your timeline.",
        createdAt: post.created_at,
      });

      post.comments.slice(0, 1).forEach((comment) => {
        list.push({
          id: `comment-${comment.id}`,
          actor: comment.author,
          message: "commented on a post in your feed.",
          createdAt: comment.created_at,
        });
      });
    });

    return list.slice(0, 14);
  }, [posts]);

  useEffect(() => {
    if (typeof window === "undefined" || !user?.id) {
      return;
    }

    const storageKey = `feed-read-notifications-${user.id}`;
    const rawValue = window.localStorage.getItem(storageKey);

    if (!rawValue) {
      setReadNotificationIds(new Set());
      return;
    }

    try {
      const ids = JSON.parse(rawValue) as string[];
      setReadNotificationIds(new Set(Array.isArray(ids) ? ids : []));
    } catch {
      setReadNotificationIds(new Set());
    }
  }, [user?.id]);

  useEffect(() => {
    if (typeof window === "undefined" || !user?.id) {
      return;
    }

    const storageKey = `feed-read-notifications-${user.id}`;
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(readNotificationIds)));
  }, [readNotificationIds, user?.id]);

  const markNotificationRead = useCallback((notificationId: string) => {
    setReadNotificationIds((current) => {
      if (current.has(notificationId)) {
        return current;
      }

      return new Set([...current, notificationId]);
    });
  }, []);

  const toggleNotificationRead = useCallback((notificationId: string) => {
    setReadNotificationIds((current) => {
      const next = new Set(current);

      if (next.has(notificationId)) {
        next.delete(notificationId);
      } else {
        next.add(notificationId);
      }

      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setReadNotificationIds(new Set(notifications.map((notification) => notification.id)));
  }, [notifications]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((notification) => !readNotificationIds.has(notification.id)).length,
    [notifications, readNotificationIds],
  );

  const followedPeople = useMemo(() => {
    const merged = followedUsers.map((followedUser) => {
      const existing = peopleById.get(followedUser.id);

      if (existing) {
        return existing;
      }

      return {
        user: followedUser,
        latestActivityAt: null,
        latestSnippet: `@${followedUser.username}`,
      };
    });

    followedUserIds.forEach((followedUserId) => {
      if (merged.some((person) => person.user.id === followedUserId)) {
        return;
      }

      const existing = peopleById.get(followedUserId);

      if (existing) {
        merged.push(existing);
      }
    });

    return merged;
  }, [followedUsers, followedUserIds, peopleById]);

  const filteredFriends = useMemo(() => {
    const term = friendSearch.trim().toLowerCase();

    if (!term) {
      return followedPeople;
    }

    return followedPeople.filter((person) => {
      const fullName = person.user.full_name.toLowerCase();
      const username = person.user.username.toLowerCase();
      const snippet = person.latestSnippet.toLowerCase();

      return fullName.includes(term) || username.includes(term) || snippet.includes(term);
    });
  }, [friendSearch, followedPeople]);

  const visiblePosts = useMemo(() => {
    const term = feedSearch.trim().toLowerCase();

    if (!term) {
      return posts;
    }

    return posts.filter((post) => {
      const author = post.author.full_name.toLowerCase();
      const username = post.author.username.toLowerCase();
      const body = post.body?.toLowerCase() ?? "";

      return author.includes(term) || username.includes(term) || body.includes(term);
    });
  }, [feedSearch, posts]);

  const currentUserAvatar = resolveAvatar(user?.profile_image_url ?? null, apiOrigin);

  if (authLoading || (!isAuthenticated && !actionError)) {
    return <div className={`_layout_main_wrapper ${isDarkMode ? "_dark_wrapper" : ""}`} />;
  }

  return (
    <>
      <div className={`_layout _layout_main_wrapper ${isDarkMode ? "_dark_wrapper" : ""}`}>
        <div className="_layout_mode_swithing_btn">
          <button 
            type="button" 
            className="_layout_swithing_btn_link" 
            aria-label="Switch mode"
            onClick={() => setIsDarkMode(!isDarkMode)}
          >
            <div className="_layout_swithing_btn">
              <div className="_layout_swithing_btn_round" />
            </div>
            <div className="_layout_change_btn_ic1">
              <svg xmlns="http://www.w3.org/2000/svg" width="11" height="16" fill="none" viewBox="0 0 11 16">
                <path fill="#fff" d="M2.727 14.977l.04-.498-.04.498zm-1.72-.49l.489-.11-.489.11zM3.232 1.212L3.514.8l-.282.413zM9.792 8a6.5 6.5 0 00-6.5-6.5v-1a7.5 7.5 0 017.5 7.5h-1zm-6.5 6.5a6.5 6.5 0 006.5-6.5h1a7.5 7.5 0 01-7.5 7.5v-1zm-.525-.02c.173.013.348.02.525.02v1c-.204 0-.405-.008-.605-.024l.08-.997zm-.261-1.83A6.498 6.498 0 005.792 7h1a7.498 7.498 0 01-3.791 6.52l-.495-.87zM5.792 7a6.493 6.493 0 00-2.841-5.374L3.514.8A7.493 7.493 0 016.792 7h-1zm-3.105 8.476c-.528-.042-.985-.077-1.314-.155-.316-.075-.746-.242-.854-.726l.977-.217c-.028-.124-.145-.09.106-.03.237.056.6.086 1.165.131l-.08.997zm.314-1.956c-.622.354-1.045.596-1.31.792a.967.967 0 00-.204.185c-.01.013.027-.038.009-.12l-.977.218a.836.836 0 01.144-.666c.112-.162.27-.3.433-.42.324-.24.814-.519 1.41-.858L3 13.52zM3.292 1.5a.391.391 0 00.374-.285A.382.382 0 003.514.8l-.563.826A.618.618 0 012.702.95a.609.609 0 01.59-.45v1z"/>
              </svg>
            </div>
            <div className="_layout_change_btn_ic2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4.389" stroke="#fff" transform="rotate(-90 12 12)" />
                <path stroke="#fff" strokeLinecap="round" d="M3.444 12H1M23 12h-2.444M5.95 5.95L4.222 4.22M19.778 19.779L18.05 18.05M12 3.444V1M12 23v-2.445M18.05 5.95l1.728-1.729M4.222 19.779L5.95 18.05" />
              </svg>
            </div>
          </button>
        </div>

        <div className="_main_layout">
                    <Navbar 
            user={user} 
            currentUserAvatar={currentUserAvatar}
            feedSearch={feedSearch}
            setFeedSearch={setFeedSearch}
                      friendsCount={followedUsers.length}
            notifications={notifications}
                      readNotificationIds={readNotificationIds}
                      unreadNotificationCount={unreadNotificationCount}
                      onMarkNotificationRead={markNotificationRead}
                      onToggleNotificationRead={toggleNotificationRead}
                      onMarkAllNotificationsRead={markAllNotificationsRead}
            handleLogout={handleLogout}
          />
          
          <div className="_mobile_navigation_bottom_wrapper">
            <div className="_mobile_navigation_bottom_wrap">
              <div className="conatiner">
                <div className="row">
                  <div className="col-xl-12 col-lg-12 col-md-12">
                    <ul className="_mobile_navigation_bottom_list">
                      <li className="_mobile_navigation_bottom_item">
                        <Link href="/feed" className="_mobile_navigation_bottom_link _mobile_navigation_bottom_link_active">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="27" fill="none" viewBox="0 0 24 27">
                            <path className="_mobile_svg" fill="#000" fillOpacity=".6" stroke="#666666" strokeWidth="1.5" d="M1 13.042c0-2.094 0-3.141.431-4.061.432-.92 1.242-1.602 2.862-2.965l1.571-1.321C8.792 2.232 10.256 1 12 1c1.744 0 3.208 1.232 6.136 3.695l1.572 1.321c1.62 1.363 2.43 2.044 2.86 2.965.432.92.432 1.967.432 4.06v6.54c0 2.908 0 4.362-.92 5.265-.921.904-2.403.904-5.366.904H7.286c-2.963 0-4.445 0-5.365-.904C1 23.944 1 22.49 1 19.581v-6.54z" />
                            <path fill="#fff" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.07 18.497h5.857v7.253H9.07v-7.253z" />
                          </svg>
                        </Link>
                      </li>
                      <li className="_mobile_navigation_bottom_item">
                        <a href="#0" className="_mobile_navigation_bottom_link" onClick={(event) => event.preventDefault()}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="27" height="20" fill="none" viewBox="0 0 27 20">
                            <path className="_dark_svg" fill="#000" fillOpacity=".6" fillRule="evenodd" d="M13.334 12.405h.138l.31.001c2.364.015 7.768.247 7.768 3.81 0 3.538-5.215 3.769-7.732 3.784h-.932c-2.364-.015-7.77-.247-7.77-3.805 0-3.543 5.405-3.774 7.77-3.789l.31-.001h.138zm0 1.787c-2.91 0-6.38.348-6.38 2.003 0 1.619 3.263 1.997 6.114 2.018l.266.001c2.91 0 6.379-.346 6.379-1.998 0-1.673-3.469-2.024-6.38-2.024z" clipRule="evenodd" />
                          </svg>
                        </a>
                      </li>
                      <li className="_mobile_navigation_bottom_item">
                        <a href="#0" className="_mobile_navigation_bottom_link" onClick={(event) => event.preventDefault()}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="25" height="27" fill="none" viewBox="0 0 25 27">
                            <path className="_dark_svg" fill="#000" fillOpacity=".6" fillRule="evenodd" d="M10.17 23.46c.671.709 1.534 1.098 2.43 1.098.9 0 1.767-.39 2.44-1.099.36-.377.976-.407 1.374-.067.4.34.432.923.073 1.3-1.049 1.101-2.428 1.708-3.886 1.708h-.003c-1.454-.001-2.831-.608-3.875-1.71a.885.885 0 01.072-1.298 1.01 1.01 0 011.374.068zM12.663 0c5.768 0 9.642 4.251 9.642 8.22 0 2.043.549 2.909 1.131 3.827.576.906 1.229 1.935 1.229 3.88-.453 4.97-5.935 5.375-12.002 5.375-6.067 0-11.55-.405-11.998-5.296-.004-2.024.649-3.053 1.225-3.959l.203-.324c.501-.814.928-1.7.928-3.502C3.022 4.25 6.897 0 12.664 0z" clipRule="evenodd" />
                          </svg>
                          <span className="_counting">{unreadNotificationCount}</span>
                        </a>
                      </li>
                      <li className="_mobile_navigation_bottom_item">
                        <a href="#0" className="_mobile_navigation_bottom_link" onClick={(event) => event.preventDefault()}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                            <path className="_dark_svg" fill="#000" fillOpacity=".6" fillRule="evenodd" d="M12.002 0c3.208 0 6.223 1.239 8.487 3.489 4.681 4.648 4.681 12.211 0 16.86-2.294 2.28-5.384 3.486-8.514 3.486-1.706 0-3.423-.358-5.03-1.097-.474-.188-.917-.366-1.235-.366-.366.003-.859.171-1.335.334-.976.333-2.19.748-3.09-.142-.895-.89-.482-2.093-.149-3.061.164-.477.333-.97.333-1.342 0-.306-.149-.697-.376-1.259C-1 12.417-.032 7.011 3.516 3.49A11.96 11.96 0 0112.002 0z" clipRule="evenodd" />
                          </svg>
                        </a>
                      </li>
                      <div className="_header_mobile_toggle">
                        <button type="button" className="_header_mobile_btn_link">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="14" fill="none" viewBox="0 0 18 14">
                            <path stroke="#666" strokeLinecap="round" strokeWidth="1.5" d="M1 1h16M1 7h16M1 13h16" />
                          </svg>
                        </button>
                      </div>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="container _custom_container">
            <div className="_layout_inner_wrap">
              <div className="row">
                <LeftSidebar 
                  suggestedPeople={suggestedPeople} 
                  apiOrigin={apiOrigin}
                  followedUserIds={followedUserIds}
                  onFollow={followUser}
                  onUnfollow={unfollowUser}
                />

                <div className="col-xl-6 col-lg-6 col-md-12 col-sm-12">
                  <div className="_layout_middle_wrap">
                    <div className="_layout_middle_inner">

                      <Composer
                        currentUserAvatar={currentUserAvatar}
                        currentUserName={user?.full_name ?? "Create post"}
                        submitLabel={posting ? "Posting..." : "Post"}
                        placeholder={`What's on your mind, ${user?.first_name ?? "there"}?`}
                        submitting={posting}
                        onValidationError={(message) => setActionError(message)}
                        onSubmit={handleCreatePost}
                      />

                      {actionError ? (
                        <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
                          <p className="_social_login_bottom_txt_para text-danger _padd_l24 _padd_r24">{actionError}</p>
                        </div>
                      ) : null}

                      {loadingPosts ? (
                        <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
                          <p className="_social_login_bottom_txt_para _padd_l24 _padd_r24">Loading feed...</p>
                        </div>
                      ) : null}

                      {!loadingPosts && visiblePosts.length === 0 ? (
                        <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
                          <p className="_social_login_bottom_txt_para _padd_l24 _padd_r24">No matching posts found.</p>
                        </div>
                      ) : null}

                      {visiblePosts.map((post) => (
                        <PostCard
                          key={post.id}
                          post={post}
                          apiOrigin={apiOrigin}
                          currentUserAvatar={currentUserAvatar}
                          openPostMenuId={openPostMenuId}
                          setOpenPostMenuId={setOpenPostMenuId}
                          openReplyCommentId={openReplyCommentId}
                          setOpenReplyCommentId={setOpenReplyCommentId}
                          commentInputs={commentInputs}
                          setCommentInputs={setCommentInputs}
                          replyInputs={replyInputs}
                          setReplyInputs={setReplyInputs}
                          togglePostLike={togglePostLike}
                          toggleCommentLike={toggleCommentLike}
                          sharePost={sharePost}
                          currentUserId={user?.id}
                          editPost={editPost}
                          deletePost={deletePost}
                          submitComment={submitComment}
                          submitReply={submitReply}
                          comments={commentsByPostId[post.id] ?? []}
                          latestNewComment={latestNewCommentByPostId[post.id] ?? null}
                          commentsOpen={openCommentsPostIds.has(post.id)}
                          commentsLoading={Boolean(commentsLoadingByPostId[post.id])}
                          previousCommentsCount={Math.max(
                            0,
                            post.comments_count - (latestNewCommentByPostId[post.id] ? 1 : 0),
                          )}
                          onToggleComments={togglePostComments}
                          onViewPreviousComments={loadPreviousCommentsForPost}
                          resolveMediaUrl={resolveMediaUrl}
                          visibilityLabel={visibilityLabel}
                          followedUserIds={followedUserIds}
                          onFollow={followUser}
                          onUnfollow={unfollowUser}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <RightSidebar
                  youMightLike={youMightLike}
                  filteredFriends={filteredFriends}
                  friendSearch={friendSearch}
                  setFriendSearch={setFriendSearch}
                  apiOrigin={apiOrigin}
                  followedUserIds={followedUserIds}
                  onFollow={followUser}
                  onUnfollow={unfollowUser}
                  onIgnore={ignoreUser}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {editingPost ? (
        <div className="_feed_modal_backdrop" onClick={() => !savingEditedPost && setEditingPost(null)}>
          <div className="_feed_modal" onClick={(event) => event.stopPropagation()}>
            <div className="_feed_modal_header">
              <h4 className="_feed_modal_title">Edit post</h4>
              <button
                type="button"
                className="_feed_modal_close"
                onClick={() => !savingEditedPost && setEditingPost(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="_feed_modal_body">
              <Composer
                key={editingPost.id}
                currentUserAvatar={currentUserAvatar}
                currentUserName={user?.full_name ?? "Edit post"}
                submitLabel={savingEditedPost ? "Saving..." : "Save changes"}
                placeholder="Update your post"
                flat
                submitting={savingEditedPost}
                initialBody={editingPost.body ?? ""}
                initialVisibility={editingPost.visibility}
                initialImageUrl={editingPost.image_url ? resolveMediaUrl(editingPost.image_url, apiOrigin) : null}
                onValidationError={(message) => setActionError(message)}
                onCancel={() => setEditingPost(null)}
                onSubmit={submitEditedPost}
              />
            </div>
          </div>
        </div>
      ) : null}

      <Confirm
        open={Boolean(deletingPost)}
        title="Delete post"
        message="This action will permanently delete your post."
        confirmLabel={deletingPostBusy ? "Deleting..." : "Delete"}
        confirming={deletingPostBusy}
        onCancel={() => {
          if (!deletingPostBusy) {
            setDeletingPost(null);
          }
        }}
        onConfirm={confirmDeletePost}
      />

      {/* <Script src="/assets/js/bootstrap.bundle.min.js" strategy="afterInteractive" /> */}
      {/* custom.js was removed in favor of React state */}
    </>
  );
}