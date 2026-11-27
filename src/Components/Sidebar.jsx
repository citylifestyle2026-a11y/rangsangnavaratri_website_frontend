import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

import {
  MdDashboard,
  MdClose,
  MdKeyboardArrowDown,
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
} from 'react-icons/md';

import { FaUsers, FaRupeeSign, FaPiggyBank } from 'react-icons/fa';

import {
  BsCalendarEventFill,
  BsFillTicketFill,
} from 'react-icons/bs';

import { FaFlag } from 'react-icons/fa6';

import '../assets/CSS/Sidebar.css';
import eventLogo from '../assets/images/logo/shubh-avsar-logo.png';

const menuItems = [
  {
    label: 'Dashboard',
    icon: <MdDashboard />,
    path: '/dashboard',
  },
  {
    label: 'User Management',
    icon: <FaUsers />,
    submenu: [
      { label: 'Users', path: '/user' },
      { label: 'Roles', path: '/role' },
      { label: 'Permissions', path: '/permission' },
      { label: 'Admins', path: '/admin' },
    ],
  },
  {
    label: 'Add Event',
    icon: <BsCalendarEventFill />,
    path: '/event',
  },
  {
    label: 'Booking',
    icon: <BsFillTicketFill />,
    path: '/booking',
  },
  {
    label: 'Incomes',
    icon: <FaPiggyBank />,
    path: '/income',
  },
  {
    label: 'Expenses',
    icon: <FaRupeeSign />,
    path: '/expense',
  },
  {
    // Label stays 'Entry Report' — the permission checks below match on it.
    label: 'Entry Report',
    icon: <FaFlag />,
    path: '/entry-report',
  },
];

export default function Sidebar() {
  const location = useLocation();

  // Current user/role/permissions — prefer the live profile (from
  // getProfile()), fall back to the user cached at login (available
  // immediately on refresh, before getProfile() resolves).
  //
  // IMPORTANT: role/permissions are resolved field-by-field, not by
  // picking `profile` OR `authUser` wholesale. `/auth/profile` serves
  // Admin and Checker/User from two different backend models — if that
  // response ever omits or differently-shapes `role`/`permissions` for
  // one of them, an all-or-nothing `profile || authUser` would silently
  // lose a value that `authUser` (set correctly at login) still has,
  // e.g. right after getProfile() resolves. Falling back per-field means
  // a gap in one response can't blank out a value the other already has.
  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const currentUser = profile || authUser;
  const role = profile?.role ?? authUser?.role;
  const userPermissions = Array.isArray(profile?.permissions)
    ? profile.permissions
    : Array.isArray(authUser?.permissions)
    ? authUser.permissions
    : [];

  const hasPermission = (permission) =>
    role === 'admin' || userPermissions.includes(permission);

  // Checker is locked to Entry Report ONLY — Dashboard, Event, Booking,
  // User Management (Users/Roles), and any future module are all hidden
  // for this role, regardless of what's added to `menuItems` later.
  const isChecker = role === 'checker';

  // Admin (the only remaining role besides Checker) keeps the existing
  // behavior unchanged, including the Entry Report permission gate below.
  const visibleMenuItems = menuItems.filter((item) => {
    if (isChecker) {
      return item.label === 'Entry Report' && hasPermission('Entry Report');
    }

    if (item.label === 'Entry Report') {
      return hasPermission('Entry Report');
    }

    return true;
  });

  const [isOpen, setIsOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState(null);

  // Desktop only: collapse the sidebar to an icon-only rail. The choice is
  // remembered, and a class on <body> lets the page content (margin-left)
  // follow the sidebar width without every page needing to know about it.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebarCollapsed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    try {
      localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0');
    } catch {
      /* storage unavailable — keep working without persistence */
    }
    return () => document.body.classList.remove('sidebar-collapsed');
  }, [collapsed]);

  const closeSidebar = () => setIsOpen(false);

  const toggleSubmenu = (label) => {
    // A submenu can't open inside the icon rail — widen the sidebar first.
    if (collapsed) setCollapsed(false);
    setExpandedMenu((prev) => (prev === label ? null : label));
  };

  // Toggle sidebar from header button
  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);

    window.addEventListener('toggle-sidebar', handleToggle);

    return () => {
      window.removeEventListener('toggle-sidebar', handleToggle);
    };
  }, []);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeSidebar();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Prevent body scroll when sidebar open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      {/* Overlay */}
      <div
        className={`overlay ${isOpen ? 'visible' : ''}`}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        {/* Header */}
        <div className='sidebarHeader'>
          <div className='logoWrap'>
            <img
              src={eventLogo}
              alt='Shubh Avsar Navratri'
              className='sidebarLogo'
            />
          </div>

          <button
            type='button'
            className='closeButton'
            onClick={closeSidebar}
            aria-label='Close sidebar'
          >
            <MdClose />
          </button>
        </div>

        {/* Collapse / expand (desktop) */}
        <button
          type='button'
          className='collapseToggle'
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <MdKeyboardDoubleArrowRight /> : <MdKeyboardDoubleArrowLeft />}
        </button>

        {/* Navigation */}
        <nav className='nav'>
          {visibleMenuItems.map((item) => {
            // =========================
            // SUBMENU ITEM
            // =========================
            if (item.submenu) {
              // Check if current route belongs to submenu
              const hasActiveSubmenu = item.submenu.some(
                (sub) => location.pathname === sub.path
              );

              // Open dropdown when clicked OR when route is active
              const isExpanded =
                expandedMenu === item.label || hasActiveSubmenu;

              return (
                <div key={item.label}>
                  <button
                    type='button'
                    className='navItem'
                    title={item.label}
                    onClick={() => toggleSubmenu(item.label)}
                  >
                    <span className='icon'>{item.icon}</span>
                    <span className='label'>{item.label}</span>

                    <span
                      className={`chevron ${
                        isExpanded ? 'rotated' : ''
                      }`}
                    >
                      <MdKeyboardArrowDown />
                    </span>
                  </button>

                  {/* Submenu */}
                  <div
                    className={`submenuWrapper ${
                      isExpanded ? 'expanded' : ''
                    }`}
                  >
                    <div className='submenuInner'>
                      <div className='submenu'>
                        {item.submenu.map((subItem) => (
                          <NavLink
                            key={subItem.label}
                            to={subItem.path}
                            className={({ isActive }) =>
                              `submenuItem ${isActive ? 'active' : ''}`
                            }
                            onClick={closeSidebar}
                          >
                            <span className='submenuDash'>-</span>
                            <span>{subItem.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // =========================
            // NORMAL MENU ITEM
            // =========================
            return (
              <NavLink
                key={item.label}
                to={item.path}
                title={item.label}
                className={({ isActive }) =>
                  `navItem ${isActive ? 'active' : ''}`
                }
                onClick={closeSidebar}
              >
                <span className='icon'>{item.icon}</span>
                <span className='label'>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}