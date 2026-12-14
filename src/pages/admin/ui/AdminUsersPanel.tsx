import { useState } from "react";
import { useUser, type StoredUser } from "@/app/providers/UserProvider";
import { useI18n } from "@/shared/i18n";

/** Панель «Пользователи» в админке: полный CRUD над аккаунтами. */
export default function AdminUsersPanel(): React.JSX.Element {
  const {
    allUsers,
    adminUpdateUser,
    adminDeleteUser,
    adminResetPassword,
    adminCreateUser,
  } = useUser();
  const { t, lang } = useI18n();
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
  });
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPass, setNewPass] = useState("");
  const [msg, setMsg] = useState("");
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
  });

  const flash = (text: string): void => {
    setMsg(text);
    window.setTimeout(() => setMsg(""), 2200);
  };

  const filtered = allUsers.filter((u) => {
    const q = search.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q)
    );
  });

  const startEdit = (u: StoredUser): void => {
    setEditingId(u.id);
    setDraft({
      name: u.name,
      username: u.username,
      email: u.email,
      phone: u.phone,
    });
  };

  const saveEdit = async (): Promise<void> => {
    if (!editingId) return;
    const ok = await adminUpdateUser(editingId, draft);
    flash(ok ? t.admin.savedOk : t.admin.saveErrorToast);
    setEditingId(null);
  };

  const doReset = async (): Promise<void> => {
    if (!resetId) return;
    if (newPass.length < 6) {
      flash(t.admin.passTooShort);
      return;
    }
    const ok = await adminResetPassword(resetId, newPass);
    flash(ok ? t.admin.passResetOk : t.admin.errorToast);
    setResetId(null);
    setNewPass("");
  };

  const doCreate = async (): Promise<void> => {
    if (!newUser.username.trim() || !newUser.password) {
      flash(t.admin.loginAndPassRequired);
      return;
    }
    const ok = await adminCreateUser(
      newUser.username,
      newUser.email,
      newUser.password,
    );
    if (ok) {
      flash(t.admin.userCreated);
      setNewUser({ username: "", email: "", password: "" });
      setCreating(false);
    } else {
      flash(t.admin.loginOrEmailTaken);
    }
  };

  return (
    <div className="panel admin-users-panel">
      <div className="admin-section-head">
        <h2>
          👤 {t.admin.tabUsers} ({allUsers.length})
        </h2>
        <div className="admin-users-actions">
          <input
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.usersSearch}
          />
          <button className="btn btn-sm" onClick={() => setCreating((c) => !c)}>
            {creating ? t.admin.cancel : t.admin.newUser}
          </button>
        </div>
      </div>

      {msg && (
        <div className="admin-toast" role="status">
          {msg}
        </div>
      )}

      {creating && (
        <div className="admin-user-create">
          <input
            placeholder={t.admin.loginPlaceholder}
            value={newUser.username}
            onChange={(e) =>
              setNewUser({ ...newUser, username: e.target.value })
            }
          />
          <input
            placeholder="Email"
            type="email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
          />
          <input
            placeholder={t.admin.passwordPlaceholder}
            value={newUser.password}
            onChange={(e) =>
              setNewUser({ ...newUser, password: e.target.value })
            }
          />
          <button className="btn btn-sm" onClick={() => void doCreate()}>
            {t.admin.create}
          </button>
        </div>
      )}

      <div className="admin-users-table-wrap">
        <table className="admin-users-table">
          <thead>
            <tr>
              <th>{t.admin.login}</th>
              <th>{t.admin.nameLabel}</th>
              <th>Email</th>
              <th>{t.admin.phone}</th>
              <th>{t.admin.password}</th>
              <th>{t.admin.registered}</th>
              <th aria-label={t.admin.actions} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td>
                  {editingId === u.id ? (
                    <input
                      value={draft.username}
                      onChange={(e) =>
                        setDraft({ ...draft, username: e.target.value })
                      }
                    />
                  ) : (
                    <b>@{u.username}</b>
                  )}
                </td>
                <td>
                  {editingId === u.id ? (
                    <input
                      value={draft.name}
                      onChange={(e) =>
                        setDraft({ ...draft, name: e.target.value })
                      }
                    />
                  ) : (
                    u.name || "—"
                  )}
                </td>
                <td>
                  {editingId === u.id ? (
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) =>
                        setDraft({ ...draft, email: e.target.value })
                      }
                    />
                  ) : (
                    u.email || "—"
                  )}
                </td>
                <td>
                  {editingId === u.id ? (
                    <input
                      value={draft.phone}
                      onChange={(e) =>
                        setDraft({ ...draft, phone: e.target.value })
                      }
                    />
                  ) : (
                    u.phone || "—"
                  )}
                </td>
                <td>
                  {resetId === u.id ? (
                    <span className="admin-reset-row">
                      <input
                        placeholder={t.admin.newPassPlaceholder}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                      />
                      <button
                        className="btn btn-sm"
                        onClick={() => void doReset()}
                      >
                        ОК
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setResetId(null)}
                      >
                        ✕
                      </button>
                    </span>
                  ) : (
                    <button
                      className="icon-btn"
                      aria-label={t.admin.resetPasswordFor.replace(
                        "{name}",
                        u.username,
                      )}
                      title={t.admin.resetPassword}
                      onClick={() => {
                        setResetId(u.id);
                        setNewPass("");
                      }}
                    >
                      🔑
                    </button>
                  )}
                </td>
                <td>
                  {new Date(u.createdAt).toLocaleDateString(
                    lang === "en" ? "en-GB" : lang === "es" ? "es-EC" : "ru-RU",
                  )}
                </td>
                <td className="admin-user-actions">
                  {editingId === u.id ? (
                    <>
                      <button
                        className="btn btn-sm"
                        onClick={() => void saveEdit()}
                      >
                        💾
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="icon-btn"
                        aria-label={t.admin.editUserFor.replace(
                          "{name}",
                          u.username,
                        )}
                        title={t.admin.editUser}
                        onClick={() => startEdit(u)}
                      >
                        ✎
                      </button>
                      <button
                        className="del-btn"
                        aria-label={t.admin.deleteUserFor.replace(
                          "{name}",
                          u.username,
                        )}
                        title={t.admin.deleteUser}
                        onClick={() => {
                          if (
                            window.confirm(
                              t.admin.deleteUserFor.replace(
                                "{name}",
                                u.username,
                              ),
                            )
                          )
                            void adminDeleteUser(u.id).then((ok) =>
                              flash(
                                ok ? t.admin.userDeleted : t.admin.errorToast,
                              ),
                            );
                        }}
                      >
                        ✕
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="admin-users-empty">
                  {t.admin.usersNotFound}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
