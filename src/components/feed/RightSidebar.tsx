import type { FeedPerson } from "@/types/feed";
import { formatRelativeTime, resolveAvatar, toTimestamp } from "@/lib/feed-utils";
import FollowButton from "@/components/feed/FollowButton";

type RightSidebarProps = {
  youMightLike: FeedPerson | null;
  filteredFriends: FeedPerson[];
  friendSearch: string;
  setFriendSearch: (value: string) => void;
  apiOrigin: string;
  followedUserIds: Set<number>;
  onFollow: (userId: number) => Promise<void>;
  onUnfollow: (userId: number) => Promise<void>;
  onIgnore: (userId: number) => void;
};

export default function RightSidebar({
  youMightLike,
  filteredFriends,
  friendSearch,
  setFriendSearch,
  apiOrigin,
  followedUserIds,
  onFollow,
  onUnfollow,
  onIgnore,
}: RightSidebarProps) {
  return (
    <div className="col-xl-3 col-lg-3 col-md-12 col-sm-12">
      <div className="_layout_right_sidebar_wrap">
        <div className="_layout_right_sidebar_inner">
          <div className="_right_inner_area_info _padd_t24 _padd_b24 _padd_r24 _padd_l24 _b_radious6 _feed_inner_area">
            <div className="_right_inner_area_info_content _mar_b24">
              <h4 className="_right_inner_area_info_content_title _title5">You Might Like</h4>
              <span className="_right_inner_area_info_content_txt">
                <a className="_right_inner_area_info_content_txt_link" href="#0" onClick={(event) => event.preventDefault()}>
                  See All
                </a>
              </span>
            </div>
            <hr className="_underline" />

            {youMightLike ? (
              <div className="_right_inner_area_info_ppl">
                <div className="_right_inner_area_info_box">
                  <div className="_right_inner_area_info_box_image">
                    <a href="#0" onClick={(event) => event.preventDefault()}>
                      <img
                        src={resolveAvatar(youMightLike.user.profile_image_url ?? null, apiOrigin)}
                        alt={youMightLike.user.full_name}
                        className="_ppl_img"
                      />
                    </a>
                  </div>
                  <div className="_right_inner_area_info_box_txt">
                    <a href="#0" onClick={(event) => event.preventDefault()}>
                      <h4 className="_right_inner_area_info_box_title">{youMightLike.user.full_name}</h4>
                    </a>
                    <p className="_right_inner_area_info_box_para">{youMightLike.latestSnippet}</p>
                  </div>
                </div>
                <div className="_right_info_btn_grp">
                  <button 
                    type="button" 
                    className="_right_info_btn_link" 
                    onClick={() => onIgnore(youMightLike.user.id)}
                  >
                    Ignore
                  </button>
                  <FollowButton
                    userId={youMightLike.user.id}
                    isFollowing={followedUserIds.has(youMightLike.user.id)}
                    onFollow={onFollow}
                    onUnfollow={onUnfollow}
                    variant="fill"
                    size="md"
                  />
                </div>
              </div>
            ) : (
              <p className="_social_login_bottom_txt_para">Your feed activity will suggest people here.</p>
            )}
          </div>
        </div>

        <div className="_layout_right_sidebar_inner">
          <div className="_feed_right_inner_area_card _padd_t24 _padd_b6 _padd_r24 _padd_l24 _b_radious6 _feed_inner_area">
            <div className="_feed_top_fixed">
              <div className="_feed_right_inner_area_card_content _mar_b24">
                <h4 className="_feed_right_inner_area_card_content_title _title5">Following</h4>
                <span className="_feed_right_inner_area_card_content_txt">
                  <a className="_feed_right_inner_area_card_content_txt_link" href="#0" onClick={(event) => event.preventDefault()}>
                    See All
                  </a>
                </span>
              </div>
              <form className="_feed_right_inner_area_card_form" onSubmit={(event) => event.preventDefault()}>
                <svg className="_feed_right_inner_area_card_form_svg" xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 17 17">
                  <circle cx="7" cy="7" r="6" stroke="#666" />
                  <path stroke="#666" strokeLinecap="round" d="M16 16l-3-3" />
                </svg>
                <input
                  className="form-control me-2 _feed_right_inner_area_card_form_inpt"
                  type="search"
                  placeholder="input search text"
                  aria-label="Search"
                  value={friendSearch}
                  onChange={(event) => setFriendSearch(event.target.value)}
                />
              </form>
            </div>

            <div className="_feed_bottom_fixed">
              {filteredFriends.length === 0 ? (
                <p className="_social_login_bottom_txt_para _mar_b16">No friends matched your search.</p>
              ) : (
                filteredFriends.map((friend) => {
                  const isOnline = Date.now() - toTimestamp(friend.latestActivityAt) < 30 * 60 * 1000;

                  return (
                    <div
                      key={`friend-${friend.user.id}`}
                      className={`_feed_right_inner_area_card_ppl ${isOnline ? "" : "_feed_right_inner_area_card_ppl_inactive"}`}
                    >
                      <div className="_feed_right_inner_area_card_ppl_box">
                        <div className="_feed_right_inner_area_card_ppl_image">
                          <a href="#0" onClick={(event) => event.preventDefault()}>
                            <img
                              src={resolveAvatar(friend.user.profile_image_url ?? null, apiOrigin)}
                              alt={friend.user.full_name}
                              className="_box_ppl_img"
                            />
                          </a>
                        </div>
                        <div className="_feed_right_inner_area_card_ppl_txt">
                          <a href="#0" onClick={(event) => event.preventDefault()}>
                            <h4 className="_feed_right_inner_area_card_ppl_title">{friend.user.full_name}</h4>
                          </a>
                          <p className="_feed_right_inner_area_card_ppl_para">{friend.latestSnippet}</p>
                        </div>
                      </div>
                      <div className="_feed_right_inner_area_card_ppl_side">
                        {isOnline ? (
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 14 14">
                            <rect width="12" height="12" x="1" y="1" fill="#0ACF83" stroke="#fff" strokeWidth="2" rx="6" />
                          </svg>
                        ) : (
                          <span>{formatRelativeTime(friend.latestActivityAt)}</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}