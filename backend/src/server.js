require("dotenv").config();
const { app } = require("./app");

const port=process.env.PORT||3000;
app.listen(port,()=>{
  console.log(`Buena Leche API escuchando en http://localhost:${port}`);
  console.log(`Swagger disponible en http://localhost:${port}/api-docs`);
});
