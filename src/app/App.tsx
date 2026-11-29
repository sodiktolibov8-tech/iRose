import { HashRouter, Route, Routes } from "react-router-dom";
import { StoreProvider } from "@/app/providers/StoreProvider";
import { I18nProvider } from "@/shared/i18n";
import HomePage from "@/pages/home/ui/HomePage";
import CatalogPage from "@/pages/catalog/ui/CatalogPage";
import FlowerDetailPage from "@/pages/flower-detail/ui/FlowerDetailPage";
import AdminPage from "@/pages/admin/ui/AdminPage";
import UserPage from "@/pages/user/ui/UserPage";

export default function App(): React.JSX.Element {
  return (
    <I18nProvider>
      <StoreProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/flower/:id" element={<FlowerDetailPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/account" element={<UserPage />} />
          </Routes>
        </HashRouter>
      </StoreProvider>
    </I18nProvider>
  );
}
