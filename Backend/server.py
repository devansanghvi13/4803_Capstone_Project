from fastapi import FastAPI


app = FastAPI()

@app.get("/")
def root():
    return "hello"

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", reload=True)