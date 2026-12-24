import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { IoPersonAddOutline } from "react-icons/io5";
import { UserData } from "../../context/UserContext";
import { groupUrl } from "../../utils/chat";
import SimpleModal from "../SimpleModal";
import UserPicker from "./UserPicker";

// Badlav ke baad server sab members ko "chatUpdated" bhejta hai, usi se chat list refresh hoti hai
const GroupInfoModal = ({ chat, onClose }) => {
  const { user } = UserData();
  const isAdmin = chat.admin === user._id;
  const [name, setName] = useState(chat.name);
  const [adding, setAdding] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (request) => {
    setBusy(true);
    try {
      await request();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const rename = async (e) => {
    e.preventDefault();
    if (await run(() => axios.put(groupUrl(chat), { name }))) toast.success("Group renamed");
  };

  const addMember = async (person) => {
    if (await run(() => axios.post(`${groupUrl(chat)}/members`, { userId: person._id })))
      toast.success(`${person.name} added`);
  };

  const removeMember = async (person) => {
    if (await run(() => axios.delete(`${groupUrl(chat)}/members/${person._id}`)))
      toast.success(`${person.name} removed`);
  };

  const leave = async () => {
    if (!confirmLeave) return setConfirmLeave(true);
    if (await run(() => axios.delete(`${groupUrl(chat)}/members/${user._id}`))) {
      toast.success("You left the group");
      onClose();
    }
  };

  const members = [user, ...chat.users];

  return (
    <SimpleModal isOpen onClose={onClose} title={adding ? "Add people" : "Group info"}>
      {adding ? (
        <div className="flex flex-col gap-3">
          <UserPicker
            excludeIds={members.map((m) => m._id)}
            onPick={addMember}
            disabled={busy}
          />
          <button onClick={() => setAdding(false)} className="btn-secondary w-full">
            Done
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {isAdmin ? (
            <form onSubmit={rename} className="flex gap-2">
              <input
                type="text"
                maxLength={50}
                className="input py-2.5"
                aria-label="Group name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button
                type="submit"
                disabled={busy || !name.trim() || name.trim() === chat.name}
                className="btn-secondary shrink-0"
              >
                Save
              </button>
            </form>
          ) : (
            <p className="text-lg font-bold text-slate-900 break-words">{chat.name}</p>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-semibold text-slate-500">
                {members.length} {members.length === 1 ? "member" : "members"}
              </h3>
              {isAdmin && (
                <button
                  onClick={() => setAdding(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700"
                >
                  <IoPersonAddOutline /> Add people
                </button>
              )}
            </div>
            <ul className="scroll-thin max-h-56 overflow-y-auto">
              {members.map((m) => (
                <li key={m._id} className="flex items-center gap-3 py-1.5">
                  <Link
                    to={m._id === user._id ? "/account" : `/user/${m._id}`}
                    className="flex items-center gap-3 min-w-0 flex-1"
                  >
                    <img src={m.profilePic?.url} alt="" className="w-9 h-9 rounded-full object-cover" />
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {m._id === user._id ? "You" : m.name}
                    </span>
                  </Link>
                  {m._id === chat.admin ? (
                    <span className="text-xs font-semibold text-slate-400">Admin</span>
                  ) : (
                    isAdmin && (
                      <button
                        onClick={() => removeMember(m)}
                        disabled={busy}
                        aria-label={`Remove ${m.name}`}
                        className="text-xs font-bold text-rose-500 hover:text-rose-600 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </div>

          <button onClick={leave} disabled={busy} className="btn-danger w-full">
            {confirmLeave ? "Tap again to leave" : "Leave group"}
          </button>
        </div>
      )}
    </SimpleModal>
  );
};

export default GroupInfoModal;
