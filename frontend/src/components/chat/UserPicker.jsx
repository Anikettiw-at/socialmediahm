import React, { useEffect, useState } from "react";
import axios from "axios";
import { IoCheckmarkCircle, IoSearchOutline } from "react-icons/io5";

// Search box + list; group banane aur member add karne dono me use hota hai
const UserPicker = ({ selectedIds = [], excludeIds = [], onPick, disabled }) => {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);

  useEffect(() => {
    // Slow purana response naye search results ko overwrite na kare
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get("/api/user/all", { params: { search: query } });
        if (active) setUsers(data);
      } catch (error) {
        console.log(error);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const visible = users.filter((u) => !excludeIds.includes(u._id));

  return (
    <div>
      <div className="relative">
        <IoSearchOutline className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          className="input py-2.5 pl-10"
          placeholder="Search people…"
          aria-label="Search people"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="scroll-thin mt-2 h-44 overflow-y-auto">
        {visible.length > 0 ? (
          visible.map((u) => {
            const selected = selectedIds.includes(u._id);
            return (
              <button
                key={u._id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onPick(u)}
                className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors text-left disabled:opacity-50"
              >
                <img src={u.profilePic?.url} className="w-9 h-9 rounded-full object-cover" alt="" />
                <span className="flex-1 text-sm font-semibold text-slate-800 truncate">{u.name}</span>
                {selected && <IoCheckmarkCircle className="w-5 h-5 text-brand-600 shrink-0" />}
              </button>
            );
          })
        ) : (
          <p className="text-center text-sm text-slate-400 py-8">No users found</p>
        )}
      </div>
    </div>
  );
};

export default UserPicker;
