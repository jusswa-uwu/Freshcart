import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import { useAuth } from "../context/AuthProvider";

/** Layout for checkout: no category nav, minimal footer, soft page background. */
export default function CheckoutLayout() {
  const { profile, signOut } = useAuth();
  const firstName = profile?.fullName.split(" ")[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#fafaf7]">
      <Header
        userName={firstName}
        onSignOut={profile ? signOut : undefined}
        deliverTo="Home, Quezon City"
        cartCount={4}
        hideNav
      />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer minimal />
    </div>
  );
}
