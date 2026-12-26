import { createContext, useContext } from "react";
export const Festival = createContext(null);
export const useFestival = () => useContext(Festival);
