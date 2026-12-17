
import { Input, Badge, Avatar } from "antd";
import {
  SearchOutlined,
  BellOutlined,
  UserOutlined,
} from "@ant-design/icons";

import styles from "./Header.module.css";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.headerRight}>
        <Input
          className={styles.searchInput}
          placeholder="Search..."
          prefix={<SearchOutlined />}
          allowClear
        />

        <Badge dot color="#3860ff">
          <BellOutlined className={styles.notificationIcon} />
        </Badge>

        <div className={styles.profile}>
          <Avatar icon={<UserOutlined />} />
          <div className={styles.profileInfo}>
            <span className={styles.profileName}>Learner</span>
            <span className={styles.profileRole}>Student</span>
          </div>
        </div>
      </div>
    </header>
  );
}
