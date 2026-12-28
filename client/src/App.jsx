import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireLogin from './components/RequireLogin';
import AuthProvider from './context/AuthProvider';
import InventoryPage from './pages/InventoryPage';
import ItemFormPage from './pages/ItemFormPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ReportPage from './pages/ReportPage';

/**
 * The pages of the app. Layout draws the header, and the matching page appears inside it.
 * The pages inside RequireLogin open only for a logged-in user.
 */
const App = () => (
  <AuthProvider>
    <Routes>
      <Route element={<Layout />}>
        {/* The keys make them two separate forms, so nothing typed in one shows up in the other */}
        <Route path="login" element={<LoginPage key="login" />} />
        <Route path="register" element={<LoginPage key="register" isNewAccount />} />
        <Route element={<RequireLogin />}>
          <Route index element={<InventoryPage />} />
          <Route path="items/new" element={<ItemFormPage />} />
          <Route path="items/:id/edit" element={<ItemFormPage />} />
          <Route path="report" element={<ReportPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  </AuthProvider>
);

export default App;
