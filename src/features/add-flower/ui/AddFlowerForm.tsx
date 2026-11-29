import { useState } from "react";
import { useStore } from "@/app/providers/StoreProvider";
import {
  flowerFormSchema,
  type FlowerForm,
} from "@/entities/flower/model/types";
import { validate } from "@/shared/lib/validate";
import { Toast } from "@/shared/ui/Layout";
import { useI18n } from "@/shared/i18n";
import { api } from "@/shared/api/client";

type Errors = Record<string, string>;

const emptyFlower: FlowerForm = {
  name: "",
  categoryId: "",
  price: 0,
  image: "",
  description: "",
  care: "",
};

export function AddFlowerForm(): React.JSX.Element {
  const { addFlower, categories } = useStore();
  const { t } = useI18n();
  const [form, setForm] = useState<FlowerForm>(emptyFlower);
  const [priceText, setPriceText] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [toast, setToast] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    const payload = { ...form, price: Number(priceText.replace(",", ".")) };
    const res = validate<FlowerForm>(flowerFormSchema, payload);
    if (!res.ok) {
      setErrors({
        name: res.errors.name ?? t.errors.flowerName,
        categoryId: res.errors.categoryId ?? t.errors.chooseCategory,
        price: res.errors.price ?? t.errors.price,
        image: res.errors.image ?? t.errors.image,
        description: res.errors.description ?? t.errors.desc,
      });
      return;
    }
    setErrors({});
    void addFlower(res.data!).then((ok) => {
      if (ok) {
        setForm(emptyFlower);
        setPriceText("");
        setToast(t.admin.toastFlower);
      } else {
        setToast("❌ Ошибка сервера");
      }
      window.setTimeout(() => setToast(null), 2600);
    });
  };

  const border = (key: keyof FlowerForm): string | undefined =>
    errors[key] ? "2px solid #c0392b" : undefined;

  return (
    <>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="fName">{t.admin.name}</label>
          <input
            id="fName"
            value={form.name}
            style={{ border: border("name") }}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder={t.admin.namePlaceholder}
          />
          {errors.name && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.name}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="fCat">{t.admin.category}</label>
          <select
            id="fCat"
            value={form.categoryId}
            style={{ border: border("categoryId") }}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="">{t.admin.chooseCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.categoryId}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="fPrice">{t.admin.price}</label>
          <input
            id="fPrice"
            type="number"
            min={0}
            value={priceText}
            style={{ border: border("price") }}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="350"
          />
          {errors.price && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.price}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="fImg">{t.admin.image}</label>
          <div className="admin-upload-row">
            <label className="admin-upload-btn" htmlFor="fImageFile">
              {uploading ? "Загрузка..." : "Загрузить фото"}
            </label>
            <input
              id="fImageFile"
              className="admin-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                setUploadError(null);
                void api.upload(file).then((res) => {
                  if (res.ok && res.data?.url) {
                    setForm({ ...form, image: res.data.url });
                  } else {
                    setUploadError(res.error ?? "Не удалось загрузить фото");
                  }
                  setUploading(false);
                  e.target.value = "";
                });
              }}
            />
          </div>
          <input
            id="fImg"
            value={form.image}
            style={{ border: border("image") }}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="https://images.unsplash.com/…"
          />
          {errors.image && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.image}
            </div>
          )}
          {uploadError && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {uploadError}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="fDesc">{t.admin.desc}</label>
          <textarea
            id="fDesc"
            rows={3}
            value={form.description}
            style={{ border: border("description") }}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={t.admin.descPlaceholder}
          />
          {errors.description && (
            <div className="hint" style={{ color: "#c0392b" }}>
              {errors.description}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="fCare">{t.admin.care}</label>
          <input
            id="fCare"
            value={form.care}
            onChange={(e) => setForm({ ...form, care: e.target.value })}
            placeholder={t.admin.carePlaceholder}
          />
        </div>

        <button className="btn" type="submit">
          {t.admin.addFlower}
        </button>
      </form>
      <Toast message={toast} />
    </>
  );
}
