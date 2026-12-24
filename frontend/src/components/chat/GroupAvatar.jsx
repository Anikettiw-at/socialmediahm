import React from "react";
import { HiUserGroup } from "react-icons/hi2";

const GroupAvatar = ({ className = "w-12 h-12" }) => (
  <span
    className={`${className} rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white flex items-center justify-center shrink-0`}
  >
    <HiUserGroup className="w-1/2 h-1/2" />
  </span>
);

export default GroupAvatar;
