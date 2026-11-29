export const initialInventoryState={search:"",category:"",loading:false,error:"",items:[]};
export function inventoryReducer(state,action){
  switch(action.type){
    case "SET_SEARCH": return {...state,search:action.value};
    case "SET_CATEGORY": return {...state,category:action.value};
    case "LOADING": return {...state,loading:true,error:""};
    case "LOADED": return {...state,loading:false,items:action.items};
    case "ERROR": return {...state,loading:false,error:action.error};
    default:return state;
  }
}
