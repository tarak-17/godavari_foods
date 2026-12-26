import { FestivalProvider } from "../festival/Festival";
import { Outlet } from "react-router-dom";
import Footer from "./Footer";

const CustomerLayout = () => {
  return (
    <div className="min-h-screen bg-white">
      <FestivalProvider>
        <Outlet />
        <Footer />
      </FestivalProvider>
    </div>
  );
};

export default CustomerLayout;