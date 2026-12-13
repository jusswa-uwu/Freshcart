import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import CheckoutLayout from "./components/CheckoutLayout";
import AuthLayout from "./components/AuthLayout";
import RequireAuth from "./components/RequireAuth";
import HomePage from "./pages/HomePage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderReceiptPage from "./pages/OrderReceiptPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AccountPage from "./pages/AccountPage";
import SetLocationPage from "./pages/SetLocationPage";
import ProductPage from "./pages/ProductPage";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />

        <Route path="product/:id" element={<ProductPage />} />
        <Route path="set-location" element={<SetLocationPage />} />

        {/* Protected customer account route */}
        <Route element={<RequireAuth />}>
          <Route path="account" element={<AccountPage />} />
        </Route>
      </Route>

      {/* Admin Protected Dashboard */}
      <Route element={<RequireAuth roles={["Administrator"]} />}>
        <Route path="admin" element={<AdminDashboard />} />
      </Route>

      {/* Protected checkout & payment receipt routes */}
      <Route element={<RequireAuth />}>
        <Route element={<CheckoutLayout />}>
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="receipt/:orderId" element={<OrderReceiptPage />} />
        </Route>
      </Route>

      {/* Sign in and create account: split-screen layout */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>
    </Routes>
  );
}
