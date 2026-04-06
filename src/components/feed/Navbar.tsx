import Link from "next/link";
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faBell,
  faChevronDown,
  faCircle,
  faCircleCheck,
  faEllipsisVertical,
  faHouse,
  faMagnifyingGlass,
  faUserGroup,
} from "@fortawesome/free-solid-svg-icons";
import { getApiOrigin } from "@/lib/api";
import { formatRelativeTime, resolveAvatar } from "@/lib/feed-utils";
import type { FeedUser, FeedNotification } from "@/types/feed";

const apiOrigin = getApiOrigin();

type NavbarProps = {
  user: FeedUser | null;
  currentUserAvatar: string;
  feedSearch: string;
  setFeedSearch: (value: string) => void;
  friendsCount: number;
  notifications: FeedNotification[];
  readNotificationIds: Set<string>;
  unreadNotificationCount: number;
  onMarkNotificationRead: (notificationId: string) => void;
  onToggleNotificationRead: (notificationId: string) => void;
  onMarkAllNotificationsRead: () => void;
  handleLogout: () => Promise<void>;
};

export default function Navbar({
  user,
  currentUserAvatar,
  feedSearch,
  setFeedSearch,
  friendsCount,
  notifications,
  readNotificationIds,
  unreadNotificationCount,
  onMarkNotificationRead,
  onToggleNotificationRead,
  onMarkAllNotificationsRead,
  handleLogout,
}: NavbarProps) {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifyDropdownOpen, setNotifyDropdownOpen] = useState(false);
  const [notifyActionsOpen, setNotifyActionsOpen] = useState(false);
  const [showOnlyUnread, setShowOnlyUnread] = useState(true);

  const visibleNotifications = showOnlyUnread
    ? notifications.filter((notification) => !readNotificationIds.has(notification.id))
    : notifications;

  useEffect(() => {
    if (!profileDropdownOpen && !notifyDropdownOpen) {
      return undefined;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (!target.closest("._header_nav_profile")) {
        setProfileDropdownOpen(false);
      }

      if (!target.closest("._header_notify_btn")) {
        setNotifyDropdownOpen(false);
        setNotifyActionsOpen(false);
      }
    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, [notifyDropdownOpen, profileDropdownOpen]);

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-light _header_nav _padd_t10">
            <div className="container _custom_container">
              <div className="_logo_wrap">
                <Link className="navbar-brand" href="/feed">
                  <img src="/assets/images/logo.svg" alt="Logo" className="_nav_logo" />
                </Link>
              </div>

              <button
                className="navbar-toggler bg-light"
                type="button"
                data-bs-toggle="collapse"
                data-bs-target="#navbarSupportedContent"
                aria-controls="navbarSupportedContent"
                aria-expanded="false"
                aria-label="Toggle navigation"
              >
                <span className="navbar-toggler-icon" />
              </button>

              <div className="collapse navbar-collapse" id="navbarSupportedContent">
                <div className="_header_form ms-auto">
                  <form className="_header_form_grp" onSubmit={(event) => event.preventDefault()}>
                    <FontAwesomeIcon className="_header_form_svg" icon={faMagnifyingGlass} />
                    <input
                      className="form-control me-2 _inpt1"
                      type="search"
                      placeholder="input search text"
                      aria-label="Search"
                      value={feedSearch}
                      onChange={(event) => setFeedSearch(event.target.value)}
                    />
                  </form>
                </div>

                <ul className="navbar-nav mb-2 mb-lg-0 _header_nav_list ms-auto _mar_r8">
                  <li className="nav-item _header_nav_item">
                    <Link className="nav-link _header_nav_link_active _header_nav_link" href="/feed">
                      <FontAwesomeIcon icon={faHouse} />
                    </Link>
                  </li>
                  <li className="nav-item _header_nav_item">
                    <a className="nav-link _header_nav_link" href="#0" onClick={(event) => event.preventDefault()}>
                      <FontAwesomeIcon icon={faUserGroup} />
                      <span className="_counting">{friendsCount}</span>
                    </a>
                  </li>
                  <li className="nav-item _header_nav_item">
                    <span
                      id="_notify_btn"
                      className="nav-link _header_nav_link _header_notify_btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        setNotifyDropdownOpen((current) => !current);
                      }}
                    >
                      <FontAwesomeIcon icon={faBell} />
                      <span className="_counting">{unreadNotificationCount}</span>
                      <div
                        id="_notify_drop"
                        className={`_notification_dropdown ${notifyDropdownOpen ? "show" : ""}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="_notifications_content">
                          <h4 className="_notifications_content_title">Notifications</h4>
                          <div className="_notification_box_right">
                            <button
                              type="button"
                              className="_notification_box_right_link"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setNotifyActionsOpen((current) => !current);
                              }}
                            >
                              <FontAwesomeIcon icon={faEllipsisVertical} />
                            </button>
                            <div className="_notifications_drop_right" style={{ display: notifyActionsOpen ? "block" : "none" }}>
                              <ul className="_notification_list">
                                <li className="_notification_item">
                                  <button
                                    type="button"
                                    className="_notification_link border-0 bg-transparent p-0"
                                    onClick={() => {
                                      onMarkAllNotificationsRead();
                                      setNotifyActionsOpen(false);
                                    }}
                                  >
                                    Mark all as read
                                  </button>
                                </li>
                              </ul>
                            </div>
                          </div>
                        </div>
                        <div className="_notifications_drop_box">
                          <div className="_notifications_drop_btn_grp">
                            <button
                              type="button"
                              className={showOnlyUnread ? "_notifications_btn_link1" : "_notifications_btn_link"}
                              onClick={(event) => {
                                event.stopPropagation();
                                setShowOnlyUnread(false);
                              }}
                            >
                              All
                            </button>
                            <button
                              type="button"
                              className={showOnlyUnread ? "_notifications_btn_link" : "_notifications_btn_link1"}
                              onClick={(event) => {
                                event.stopPropagation();
                                setShowOnlyUnread(true);
                              }}
                            >
                              Unread
                            </button>
                          </div>
                          <div className="_notifications_all">
                            {visibleNotifications.length === 0 ? (
                              <div className="_notification_box">
                                <div className="_notification_txt">
                                  <p className="_notification_para">No notifications to show.</p>
                                </div>
                              </div>
                            ) : (
                              visibleNotifications.map((notification) => {
                                const isUnread = !readNotificationIds.has(notification.id);

                                return (
                                  <div
                                    key={notification.id}
                                    className={`_notification_box ${isUnread ? "_notification_box_unread" : ""}`}
                                    onClick={() => onMarkNotificationRead(notification.id)}
                                  >
                                    <div className="_notification_image">
                                      <img
                                        src={resolveAvatar(notification.actor.profile_image_url ?? null, apiOrigin)}
                                        alt={notification.actor.full_name}
                                        className="_notify_img"
                                      />
                                    </div>
                                    <div className="_notification_txt">
                                      <p className="_notification_para">
                                        <span className="_notify_txt_link">{notification.actor.full_name}</span>
                                        {` ${notification.message}`}
                                      </p>
                                      <div className="_nitification_time">
                                        <span>{formatRelativeTime(notification.createdAt)}</span>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      className="_notification_read_toggle"
                                      aria-label={isUnread ? "Mark as read" : "Mark as unread"}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        onToggleNotificationRead(notification.id);
                                      }}
                                    >
                                      <FontAwesomeIcon icon={isUnread ? faCircle : faCircleCheck} />
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    </span>
                  </li>
                </ul>

                <div className="_header_nav_profile">
                  <div
                    className="_header_nav_profile_image"
                    onClick={() => setProfileDropdownOpen((current) => !current)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setProfileDropdownOpen((current) => !current);
                      }
                    }}
                  >
                    <img
                      src={currentUserAvatar}
                      alt="Image"
                      className="_nav_profile_img"
                      style={{ borderRadius: "999px", objectFit: "cover" }}
                    />
                  </div>
                  <div className="_header_nav_dropdown" onClick={() => setProfileDropdownOpen((current) => !current)}>
                    <p className="_header_nav_para">{user?.full_name ?? "Profile"}</p>
                    <button
                      id="_profile_drop_show_btn"
                      className="_header_nav_dropdown_btn _dropdown_toggle"
                      type="button"
                      onClick={(event) => event.preventDefault()}
                    >
                      <FontAwesomeIcon icon={faChevronDown} />
                    </button>
                  </div>
                  <div id="_prfoile_drop" className={`_nav_profile_dropdown _profile_dropdown ${profileDropdownOpen ? "show" : ""}`}>
                    <div className="_nav_profile_dropdown_info">
                      <div className="_nav_profile_dropdown_image">
                          <img
                            src={currentUserAvatar}
                            alt="Image"
                            className="_nav_drop_img"
                            style={{ borderRadius: "999px", objectFit: "cover" }}
                          />
                      </div>
                      <div className="_nav_profile_dropdown_info_txt">
                        <h4 className="_nav_dropdown_title">{user?.full_name}</h4>
                          <a href="#0" className="_nav_drop_profile" onClick={(event) => event.preventDefault()}>
                            View Profile
                          </a>
                      </div>
                    </div>
                    <hr />
                    <ul className="_nav_dropdown_list">
                      <li className="_nav_dropdown_list_item">
                        <a href="#0" className="_nav_dropdown_link" onClick={(event) => event.preventDefault()}>
                          <div className="_nav_drop_info">Settings</div>
                        </a>
                      </li>
                      <li className="_nav_dropdown_list_item">
                        <a href="#0" className="_nav_dropdown_link" onClick={(event) => event.preventDefault()}>
                          <div className="_nav_drop_info">Help & Support</div>
                        </a>
                      </li>
                      <li className="_nav_dropdown_list_item">
                        <a
                          href="#0"
                          className="_nav_dropdown_link"
                          onClick={(event) => {
                            event.preventDefault();
                            void handleLogout();
                          }}
                        >
                          <div className="_nav_drop_info">Log Out</div>
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          <div className="_header_mobile_menu">
            <div className="_header_mobile_menu_wrap">
              <div className="container">
                <div className="_header_mobile_menu">
                  <div className="row">
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_header_mobile_menu_top_inner">
                        <div className="_header_mobile_menu_logo">
                          <Link href="/feed" className="_mobile_logo_link">
                            <img src="/assets/images/logo.svg" alt="Image" className="_nav_logo" />
                          </Link>
                        </div>
                        <div className="_header_mobile_menu_right">
                          <form className="_header_form_grp" onSubmit={(event) => event.preventDefault()}>
                            <a href="#0" className="_header_mobile_search" onClick={(event) => event.preventDefault()}>
                              <FontAwesomeIcon icon={faMagnifyingGlass} />
                            </a>
                          </form>
                          <div className="_header_mobile_toggle">
                            <button type="button" className="_header_mobile_btn_link">
                              <FontAwesomeIcon icon={faBars} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
    </>
  );
}
