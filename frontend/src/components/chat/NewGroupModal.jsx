import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { IoClose } from "react-icons/io5";
import SimpleModal from "../SimpleModal";
import UserPicker from "./UserPicker";

const NewGroupModal = ({ onClose, onCreated }) => {
  const [name, setName] = useState("");
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);

  const toggle = (user) =>
    setMembers((prev) =>
      prev.some((m) => m._id === user._id)
        ? prev.filter((m) => m._id !== user._id)
        : [...prev, user]
    );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await axios.post("/api/messages/group", {
        name,
        users: members.map((m) => m._id),
      });
      onCreated(data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
      setSaving(false);
    }
  };

  return (
    <SimpleModal isOpen onClose={onClose} title="New group">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="text"
          autoFocus
          maxLength={50}
          className="input py-2.5"
          placeholder="Group name"
          aria-label="Group name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        {members.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => (
              <button
                key={m._id}
                type="button"
                onClick={() => toggle(m)}
                aria-label={`Remove ${m.name}`}
                className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold"
              >
                {m.name}
                <IoClose className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        )}

        <UserPicker selectedIds={members.map((m) => m._id)} onPick={toggle} />

        <button
          type="submit"
          disabled={saving || !name.trim() || members.length < 2}
          className="btn-primary w-full"
        >
          {saving ? "Creating…" : "Create group"}
        </button>
        {members.length < 2 && (
          <p className="text-center text-xs text-slate-400">Pick at least 2 people</p>
        )}
      </form>
    </SimpleModal>
  );
};

export default NewGroupModal;
