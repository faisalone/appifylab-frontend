import { resolveAvatar } from "@/lib/feed-utils";
import type { FeedPerson } from "@/types/feed";
import FollowButton from "@/components/feed/FollowButton";

type LeftSidebarProps = {
  suggestedPeople: FeedPerson[];
  apiOrigin: string;
  followedUserIds: Set<number>;
  onFollow: (userId: number) => Promise<void>;
  onUnfollow: (userId: number) => Promise<void>;
};

export default function LeftSidebar({
  suggestedPeople,
  apiOrigin,
  followedUserIds,
  onFollow,
  onUnfollow,
}: LeftSidebarProps) {
  return (
    <div className="col-xl-3 col-lg-3 col-md-12 col-sm-12">
      <div className="_layout_left_sidebar_wrap">
        <div className="_layout_left_sidebar_inner">
          <div className="_left_inner_area_explore _padd_t24 _padd_b6 _padd_r24 _padd_l24 _b_radious6 _feed_inner_area">
            <h4 className="_left_inner_area_explore_title _title5 _mar_b24">Explore</h4>
            <ul className="_left_inner_area_explore_list">
              <li className="_left_inner_area_explore_item _explore_item">
                <a href="#0" className="_left_inner_area_explore_link" onClick={(event) => event.preventDefault()}>
                  Learning
                </a>
                <span className="_left_inner_area_explore_link_txt">New</span>
              </li>
              <li className="_left_inner_area_explore_item">
                <a href="#0" className="_left_inner_area_explore_link" onClick={(event) => event.preventDefault()}>
                  Insights
                </a>
              </li>
              <li className="_left_inner_area_explore_item">
                <a href="#0" className="_left_inner_area_explore_link" onClick={(event) => event.preventDefault()}>
                  Find Friends
                </a>
              </li>
              <li className="_left_inner_area_explore_item">
                <a href="#0" className="_left_inner_area_explore_link" onClick={(event) => event.preventDefault()}>
                  Bookmarks
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="_layout_left_sidebar_inner">
          <div className="_left_inner_area_suggest _padd_t24 _padd_b6 _padd_r24 _padd_l24 _b_radious6 _feed_inner_area">
            <div className="_left_inner_area_suggest_content _mar_b24">
              <h4 className="_left_inner_area_suggest_content_title _title5">Suggested People</h4>
              <span className="_left_inner_area_suggest_content_txt">
                <a className="_left_inner_area_suggest_content_txt_link" href="#0" onClick={(event) => event.preventDefault()}>
                  See All
                </a>
              </span>
            </div>

            {suggestedPeople.length === 0 ? (
              <p className="_social_login_bottom_txt_para">No people yet. Interact more to discover people.</p>
            ) : (
              suggestedPeople.map((person) => (
                <div key={person.user.id} className="_left_inner_area_suggest_info">
                  <div className="_left_inner_area_suggest_info_box">
                    <div className="_left_inner_area_suggest_info_image">
                      <a href="#0" onClick={(event) => event.preventDefault()}>
                        <img
                          src={resolveAvatar(person.user.profile_image_url ?? null, apiOrigin)}
                          alt={person.user.full_name}
                          className="_info_img"
                        />
                      </a>
                    </div>
                    <div className="_left_inner_area_suggest_info_txt">
                      <a href="#0" onClick={(event) => event.preventDefault()}>
                        <h4 className="_left_inner_area_suggest_info_title">{person.user.full_name}</h4>
                      </a>
                      <p className="_left_inner_area_suggest_info_para">@{person.user.username}</p>
                    </div>
                  </div>
                  <div className="_left_inner_area_suggest_info_link">
                    <FollowButton
                      userId={person.user.id}
                      isFollowing={followedUserIds.has(person.user.id)}
                      onFollow={onFollow}
                      onUnfollow={onUnfollow}
                      variant="outline"
                      size="sm"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}