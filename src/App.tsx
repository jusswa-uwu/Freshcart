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
import RiderRegisterPage from "./pages/RiderRegisterPage";
import RiderDashboard from "./pages/RiderDashboard";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />

        <Route path="product/:id" element={<ProductPage />} />

        {/* Customer-only location setting */}
        <Route element={<RequireAuth roles={["Customer"]} />}>
          <Route path="set-location" element={<SetLocationPage />} />
        </Route>

        {/* Customer & Administrator account editing */}
        <Route element={<RequireAuth roles={["Customer", "Administrator"]} />}>
          <Route path="account" element={<AccountPage />} />
        </Route>
      </Route>

      {/* Admin Protected Dashboard */}
      <Route element={<RequireAuth roles={["Administrator"]} />}>
        <Route path="admin" element={<AdminDashboard />} />
      </Route>

      {/* Delivery Rider Protected Mobile Dashboard */}
      <Route element={<RequireAuth roles={["Rider"]} />}>
        <Route path="rider" element={<RiderDashboard />} />
      </Route>

      {/* Customer-only checkout; receipt viewable by Customer or Administrator */}
      <Route element={<RequireAuth roles={["Customer"]} />}>
        <Route element={<CheckoutLayout />}>
          <Route path="checkout" element={<CheckoutPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth roles={["Customer", "Administrator"]} />}>
        <Route element={<CheckoutLayout />}>
          <Route path="receipt/:orderId" element={<OrderReceiptPage />} />
        </Route>
      </Route>

      {/* Sign in, customer sign up, and delivery rider sign up */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="rider-signup" element={<RiderRegisterPage />} />
      </Route>
    </Routes>
  );
}
