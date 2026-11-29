import { createContext,useContext,useMemo,useState } from "react";
import api from "../services/api";

const AuthContext=createContext(null);
export function AuthProvider({children}){
  const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem("buena_leche_user")||"null"));
  const [token,setToken]=useState(()=>localStorage.getItem("buena_leche_token"));
  async function login(email,password){
    const {data}=await api.post("/api/auth/login",{email,password});
    localStorage.setItem("buena_leche_token",data.token);
    localStorage.setItem("buena_leche_user",JSON.stringify(data.user));
    setToken(data.token); setUser(data.user);
    return data.user;
  }
  function logout(){localStorage.removeItem("buena_leche_token");localStorage.removeItem("buena_leche_user");setToken(null);setUser(null);}
  const value=useMemo(()=>({user,token,login,logout,isAuthenticated:Boolean(token&&user),permissions:user?.permissions||[]}),[user,token]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){return useContext(AuthContext);}
