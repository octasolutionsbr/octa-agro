from fastapi import FastAPI, Request

app = FastAPI()

@app.post('/webhook/whatsapp')
async def whatsapp_incoming_message(request: Request):
    print("Webhook hit")
    return {"status": "processed"}
