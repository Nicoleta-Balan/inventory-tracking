import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import InventoryPage from './pages/InventoryPage';
import ItemFormPage from './pages/ItemFormPage';
import NotFoundPage from './pages/NotFoundPage';
import ReportPage from './pages/ReportPage';

/** The pages of the app. Layout draws the header, and the matching page appears inside it. */
const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<InventoryPage />} />
      <Route path="items/new" element={<ItemFormPage />} />
      <Route path="items/:id/edit" element={<ItemFormPage />} />
      <Route path="report" element={<ReportPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);

export default App;
