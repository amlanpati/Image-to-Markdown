import uvicorn
import time # For mock delay
import subprocess
import uuid
import os

from fastapi import FastAPI, File, UploadFile, BackgroundTasks, status
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel # Corrected import

# Define a request model for our conversion endpoint
class DocumentData(BaseModel):
    markdown_text: str

# Initialize the FastAPI app
app = FastAPI()

# --- Add CORS Middleware ---
origins = [
    "http://localhost:3000",
    "localhost:3000"
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Endpoints ---

@app.get("/")
def read_root():
    return {"message": "Image to Markup Converter API is running!"}


# --- MOCK process_image ---
@app.post("/api/v1/process-image")
async def process_image(file: UploadFile = File(...)):
    """
    Placeholder: This endpoint simulates a delay and returns mock markdown.
    """
    print(f"Received file: {file.filename} (Using Mock Response)")

    # Simulate a delay
    time.sleep(2)

    # Mock response with $ delimiters for KaTeX/Pandoc
    mock_markdown = f"""
## Mock Data for: {file.filename}

This is a **placeholder** response with math using dollar signs.

### Sample Equation
Here is a sample equation:
$E = mc^2$

### Another Equation
$\\frac{'a'}{'b'} + c = d$

### Sample List
1.  First item
2.  Second item with $x^2$.

> A blockquote.
    """

    return {"markdown": mock_markdown}
# --- END MOCK process_image ---


# --- REAL convert_document using Pandoc ---
@app.post("/api/v1/convert-document")
async def convert_document(data: DocumentData, background_tasks: BackgroundTasks):
    """
    Real: This endpoint uses Pandoc to convert markdown
    (with $ LaTeX $) into a .docx file.
    """
    print("Received markdown for .docx conversion.")

    input_text = data.markdown_text
    temp_filename = f"temp_output_{uuid.uuid4()}.docx"

    # Command uses markdown+tex_math_dollars extension
    command = ["pandoc", "-f", "markdown+tex_math_dollars", "-t", "docx", "-o", temp_filename]

    try:
        process = subprocess.run(
            command,
            input=input_text, # Use the direct input text
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=True
        )

        background_tasks.add_task(os.remove, temp_filename)

        return FileResponse(
            path=temp_filename,
            media_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            filename="converted_document.docx"
        )

    except subprocess.CalledProcessError as e:
        print(f"Pandoc Error: {e.stderr}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"message": "Document conversion failed", "error": e.stderr},
        )
    except FileNotFoundError:
        print("Pandoc command not found.")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"message": "Pandoc not found. Is it installed and in your PATH?"},
        )
# --- END REAL convert_document ---


# --- Run the App ---
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)