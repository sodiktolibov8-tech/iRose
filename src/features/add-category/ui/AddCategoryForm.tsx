import { useState } from "react";
import { useStore } from "@/app/providers/StoreProvider";
import {
  categoryFormSchema,
  type CategoryForm,
} from "@/entities/category/model/types";
import { validate } from "@/shared/lib/validate";
import { Toast } from "@/shared/ui/Layout";
import { useI18n } from "@/shared/i18n";

type Errors = Record<string, string>;

export function AddCategoryForm(): React.JSX.Element {
  const { addCategory } = useStore();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [toast, setToast] = useState<string | null>(null);

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    const res = validate<CategoryForm>(categoryFormSchema, { name });
    if (!res.ok) {
      // Локализуем ошибку Zod по ключу схемы
      return setErrors({ name: t.errors.catName });
    }
    setErrors({});
    void addCategory(res.data!.name).then((ok) => {
      if (ok) {
        setName("");
        setToast(t.admin.toastCat);
        window.setTimeout(() => setToast(null), 2600);
      } else {
        setToast("❌ Ошибка сервера");
        window.setTimeout(() => setToast(null), 2600);
      }
    });
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="catName">{t.admin.catLabel}</label>
          <input
            id="catName"
            value={name}
            style={{ border: errors.name ? "2px solid #c0392b" : undefined }}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.admin.catPlaceholder}
          />
          {errors.name && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.name}
            </div>
          )}
        </div>
        <button className="btn" type="submit">
          {t.admin.addCat}
        </button>
      </form>
      <Toast message={toast} />
    </>
  );
}
