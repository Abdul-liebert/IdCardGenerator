"use client";
import { use, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import IDCardCanvas, {IDCardCanvasHandle} from "./idCardCanvas";
export default function RemoveBgTool() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [name, setName] = useState('');
  const [prodi, setProdi] = useState('');
  const [nim, setNim] = useState('')

  // Start camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { aspectRatio: 3 / 4 },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          setStreaming(true);
        }
      } catch (err) {
        console.error("Camera access error:", err);
      }
    };

    startCamera();
    return () => {
      videoRef.current?.srcObject &&
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((track) => track.stop());
    };
  }, []);

  const idCardRef = useRef<IDCardCanvasHandle>(null);

  const handleCountdownAndCapture = () => {
    setCountdown(3); // mulai dari 3 detik
    setIsCountingDown(true);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsCountingDown(false);
          handleCapture(); // ambil foto setelah timer habis
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas) {
      const ctx = canvas.getContext("2d");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (!blob) return;
        const file = new File([blob], "captured.jpg", { type: "image/jpg" });
        uploadImage(file);
      }, "image/jpg");
    }
  };

  const handleUpload = () => {
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      uploadImage(file);
    }
  };

  const uploadImage = async (file: File) => {
    if (file.size > 8 * 4096 * 4096) {
      alert("Gambar terlalu besar (max 8 MB).");
      return;
    }

    setLoading(true);
    setResultUrl(null);

    const form = new FormData();
    form.append("image_file", file);
    form.append("size", "auto");

    const res = await fetch("/api/removebg", { method: "POST", body: form });

    if (res.ok) {
      const blob = await res.blob();

      const imageBitmap = await createImageBitmap(blob);
      console.log ("ImageBitmap created:", imageBitmap);
      setResultUrl(URL.createObjectURL(blob));
    } else {
      const err = await res.json();
      alert("Gagal: " + err.error);
    }
    setLoading(false);
  };

  return (
    <div className="grid md:grid-cols-2 gap-6 p-6">
      {/* Left Panel */}
          <Card>

              <CardContent className="space-y-4 p-4">
                        <Label className="flex justify-center">Preview Camera</Label>
                  
          <div className="relative w-full">
            <video ref={videoRef} className="w-full rounded-md border scale-x-[-1]" />
            <Button
              onClick={handleCountdownAndCapture}
              className="absolute bottom-4 left-1/2 -translate-x-1/2"
              variant="secondary"
            >
              Capture
            </Button>
            {isCountingDown && (
              <div className="absolute inset-0 flex items-center justify-center text-white text-6xl font-bold bg-black/50 z-50">
                {countdown}
              </div>
            )}

            <Separator className="mt-5" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="upload">Upload Image</Label>

            <Input
              id="upload"
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleUpload}
            ></Input>
          </div>

          <Button onClick={handleUpload} disabled={loading}>
            {loading ? "Processing..." : "Remove Background"}
          </Button>

          <canvas ref={canvasRef} className="hidden" />
        </CardContent>
      </Card>

      {/* Right Panel */}

      <Card>
        <CardContent className="p-4">
          <Label className="flex justify-center">Preview Result</Label>
          {resultUrl ? (
            <>
               <IDCardCanvas  ref={idCardRef} photoUrl={resultUrl} name={name} prodi={prodi} nim={nim}/>
               <div className="flex-col">
                <div className="mt-4">
                  <Label htmlFor="name">Nama Mahasiswa</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Masukkan nama mahasiswa"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <div className="flex">
                  <div className="mt-4 me-2">
                    <Label htmlFor="prodi">Program Studi</Label>
                    <Input
                      id="prodi"
                      type="text"
                      placeholder="Masukkan program studi"
                      value={prodi}
                      onChange={(e) => setProdi(e.target.value)}
                      className="mt-2"
                    />
                  </div>
                  <div className="mt-4">
                    <Label htmlFor="nim">NIM</Label>
                    <Input
                      id="nim"
                      type="text"
                      placeholder="Masukkan NIM"
                      value={nim}
                      onChange={(e) => setNim(e.target.value)}
                      className="mt-2"
                    />
                  </div>
                </div>
               </div>
                <Button
                  className="mt-4"
                  onClick={() => {
                    idCardRef.current?.download();
                  }}
                  disabled={isProcessing}
                >
                  Download Hasil
                </Button>
                <div className="mt-4"></div>
            </>
          ) : (
            <p className="text-muted-foreground mt-4">
              Hasil akan muncul di sini setelah proses selesai.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
