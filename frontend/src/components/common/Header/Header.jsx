
import { Input, Badge, Avatar, Button } from "antd";
import {
  SearchOutlined,
  BellOutlined,
  UserOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";

import styles from "./Header.module.css";

export default function Header({
  onBack,
  backDisabled = false,
}) {
  return (
    <header
      className={styles.header}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "20px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          paddingLeft: "24px",
        }}
      >
        {onBack && (
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            disabled={backDisabled}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              color: "#52627c",
              fontSize: "13px",
              fontWeight: 500,
            }}
          >
            Back to Dashboard
          </Button>
        )}
      </div>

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
