import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import {
  MdDashboard,
  MdClose,
  MdKeyboardArrowDown,
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
} from 'react-icons/md';

import { FaUsers, FaRupeeSign, FaPiggyBank, FaUserFriends } from 'react-icons/fa';

import {
  BsCalendarEventFill,
  BsFillTicketFill,
} from 'react-icons/bs';

import { FaFlag } from 'react-icons/fa6';

import '../assets/CSS/Sidebar.css';
import eventLogo from '../assets/images/logo/shubh-avsar-logo.png';
import usePermissions from '../hooks/usePermissions';
import { ACCESS } from '../utilits/permissions';

// Every item (and every submenu link) says what it needs through `access`
// (see ACCESS in utilits/permissions.js — the same rules the routes use).
// A menu item is only shown when the person has that access; a submenu
// parent is only shown when at least one of its links is.
const menuItems = [
  {
    label: 'Dashboard',
    icon: <MdDashboard />,
    path: '/dashboard',
    access: ACCESS.dashboard,
  },
  {
    label: 'User Management',
    icon: <FaUsers />,
    submenu: [
      { label: 'Users', path: '/user', access: ACCESS.user },
      { label: 'Roles', path: '/role', access: ACCESS.role },
      { label: 'Permissions', path: '/permission', access: ACCESS.permission },
      { label: 'Admins', path: '/admin', access: ACCESS.admin },
    ],
  },
  {
    label: 'Event Management',
    icon: <BsCalendarEventFill />,
    submenu: [
      { label: 'Events', path: '/event', access: ACCESS.event },
      { label: 'Create Event', path: '/create-event', access: ACCESS.eventCreate },
    ],
  },
  {
    label: 'Ticket Management',
    icon: <BsFillTicketFill />,
    path: '/ticket-management',
    access: ACCESS.ticketType,
  },
  {
    label: 'Booking',
    icon: <BsFillTicketFill />,
    path: '/booking',
    access: ACCESS.booking,
  },
  {
    label: 'Crew',
    icon: <FaUserFriends />,
    submenu: [
      { label: 'Crew Members', path: '/crew', access: ACCESS.crew },
      { label: 'Crew Category', path: '/crew-categories', access: ACCESS.crewCategory },
    ],
  },
  {
    label: 'Incomes',
    icon: <FaPiggyBank />,
    path: '/income',
    access: ACCESS.income,
  },
  {
    label: 'Expenses',
    icon: <FaRupeeSign />,
    path: '/expense',
    access: ACCESS.expense,
  },
  {
    label: 'Entry Report',
    icon: <FaFlag />,
    path: '/entry-report',
    access: ACCESS.entryReport,
  },
];

export default function Sidebar() {
  const location = useLocation();

  // What the logged-in person may open. Comes from the fresh server profile;
  // Admin sees everything. See hooks/usePermissions.js.
  const { allows, ready } = usePermissions();

  // Keep only the menu links this person has access to, and drop a
  // submenu parent whose links are all hidden.
  const visibleMenuItems = ready
    ? menuItems
        .map((item) =>
          item.submenu
            ? { ...item, submenu: item.submenu.filter((sub) => allows(sub.access)) }
            : item
        )
        .filter((item) =>
          item.submenu ? item.submenu.length > 0 : allows(item.access)
        )
    : [];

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