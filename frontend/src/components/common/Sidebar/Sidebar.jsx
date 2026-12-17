
import { useNavigate, useLocation } from "react-router-dom";
import {
  HomeOutlined,
  ReadOutlined,
  CalendarOutlined,
  CodeOutlined,
  CarryOutOutlined,
  ProfileOutlined,
  AppstoreOutlined,
  SafetyCertificateOutlined,
  SolutionOutlined,
  SettingOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons";

import styles from "./Sidebar.module.css";

const menuItems = [
  { name: "Dashboard", icon: <HomeOutlined />, path: "/dashboard" },
  { name: "Courses", icon: <ReadOutlined />, path: "/courses" },
  { name: "Calendar", icon: <CalendarOutlined />, path: "/calendar" },
  { name: "Labs", icon: <CodeOutlined />, path: "/labs" },
  { name: "Assessments", icon: <CarryOutOutlined />, path: "/assessments" },
  { name: "Assignments", icon: <ProfileOutlined />, path: "/assignments" },
  { name: "Micro-Pro...", icon: <AppstoreOutlined />, path: "/micro-projects" },
  { name: "Certificat...", icon: <SafetyCertificateOutlined />, path: "/certifications" },
  { name: "Jobs", icon: <SolutionOutlined />, path: "/jobs", notification: true },
  { name: "Settings", icon: <SettingOutlined />, path: "/settings" },
  { name: "Help", icon: <QuestionCircleOutlined />, path: "/help" },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <div className={styles.logoMark}>
          <span />
          <span />
          <span />
        </div>
      </div>

      <nav className={styles.navigation}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;

          return (
            <button
              key={item.path}
              type="button"
              title={item.name}
              className={`${styles.navItem} ${
                isActive ? styles.active : ""
              }`}
              onClick={() => navigate(item.path)}
            >
              <span className={styles.navIcon}>{item.icon}</span>

              <span className={styles.navLabel}>{item.name}</span>

              {item.notification && (
                <span className={styles.notificationDot} />
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
