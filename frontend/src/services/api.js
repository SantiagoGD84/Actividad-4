import axios from "axios";

const api=axios.create({
  baseURL:import.meta.env.VITE_API_URL||"",
  timeout:10000
});
api.interceptors.request.use(config=>{
  const token=localStorage.getItem("buena_leche_token");
  if(token) config.headers.Authorization=`Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  response=>response,
  async error=>{
    const status=error.response?.status;
    if(status===401) {
      localStorage.removeItem("buena_leche_token");
      localStorage.removeItem("buena_leche_user");
    }
    const config=error.config;
    const retryable=!status || [502,503,504].includes(status);
    if(config && config.method==="get" && retryable){
      config.__retryCount=config.__retryCount||0;
      if(config.__retryCount<6){
        config.__retryCount+=1;
        await new Promise(resolve=>setTimeout(resolve,500*config.__retryCount));
        return api(config);
      }
    }
    return Promise.reject(error);
  }
);
export default api;
