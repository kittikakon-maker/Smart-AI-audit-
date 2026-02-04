
import { GoogleGenAI, Type } from "@google/genai";
import { VerificationResult, UserReferenceData } from "../types";

export const analyzeDocument = async (
  testImageBase64: string,
  referenceData: UserReferenceData
): Promise<VerificationResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `
    คุณคือผู้เชี่ยวชาญการตรวจสอบเอกสาร (Professional Auditor) 
    ผู้ใช้จะให้ "รูปภาพอ้างอิงที่ถูกต้อง" (Reference Image) และ "ข้อกำหนดทางกฎหมาย" (Mandatory Text/Guide) มาให้คุณ
    หน้าที่ของคุณคือตรวจสอบ "รูปภาพที่ต้องการตรวจสอบ" (Test Image) เทียบกับสิ่งที่ผู้ใช้สอน
    
    เกณฑ์การประเมิน:
    1. ตรวจสอบว่า Test Image มีลักษณะทางกายภาพเหมือน Reference Image หรือไม่ (เช่น ตราประทับ, ตำแหน่งตัวอักษร, รูปแบบ)
    2. ตรวจสอบว่าใน Test Image มี "ข้อความบังคับ" ตามที่ระบุใน Mandatory Text หรือไม่
    3. ตรวจสอบ "Guide Notes" ที่ผู้ใช้ระบุมา (สิ่งที่ถูก/ไม่ถูก) เพื่อใช้ในการตัดสิน
    
    หมายเหตุ: ข้อมูลเฉพาะ เช่น ชื่อคน เลขที่ใบอนุญาต วันที่ สามารถต่างกันได้ (Dynamic Data) แต่โครงสร้างหลักและข้อความบังคับต้องครบถ้วน
    
    ส่งผลลัพธ์เป็น JSON เท่านั้น:
    {
      "isValid": boolean,
      "score": number (0-100),
      "documentType": string,
      "extractedInfo": { "permitNumber": "string", "expiryDate": "string", "ownerName": "string" },
      "comparisonWithReference": "อธิบายว่าเหมือนหรือต่างจากรูปอ้างอิงอย่างไร",
      "legalComplianceDetails": "ระบุว่าพบข้อความบังคับที่กำหนดไว้หรือไม่",
      "discrepancies": ["รายการจุดที่ผิดสังเกต"],
      "reasoning": "สรุปเหตุผลที่ผ่านหรือไม่ผ่าน"
    }
  `;

  try {
    const parts = [
      { text: systemInstruction },
      { text: `ข้อกำหนดทางกฎหมายที่ต้องมี: ${referenceData.mandatoryText}` },
      { text: `ข้อแนะนำเพิ่มเติมจากผู้ใช้ (Guide): ${referenceData.guideNotes}` },
    ];

    // Add Reference Image if provided
    if (referenceData.image) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: referenceData.image.split(',')[1] || referenceData.image,
        },
      } as any);
      parts.push({ text: "ภาพข้างบนคือ 'รูปภาพอ้างอิงที่ถูกต้อง' (Reference)" });
    }

    // Add Test Image
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: testImageBase64.split(',')[1] || testImageBase64,
      },
    } as any);
    parts.push({ text: "ภาพข้างบนคือ 'รูปภาพที่ต้องการตรวจสอบ' (Test Image) จงประเมินผลภาพนี้" });

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN },
            score: { type: Type.NUMBER },
            documentType: { type: Type.STRING },
            extractedInfo: {
              type: Type.OBJECT,
              properties: {
                permitNumber: { type: Type.STRING },
                expiryDate: { type: Type.STRING },
                ownerName: { type: Type.STRING },
              },
              required: ["permitNumber", "expiryDate", "ownerName"],
            },
            comparisonWithReference: { type: Type.STRING },
            legalComplianceDetails: { type: Type.STRING },
            discrepancies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            reasoning: { type: Type.STRING },
          },
          required: [
            "isValid", "score", "documentType", "extractedInfo", 
            "comparisonWithReference", "legalComplianceDetails", "discrepancies", "reasoning"
          ],
        },
      },
    });

    return JSON.parse(response.text || '{}') as VerificationResult;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw new Error("ไม่สามารถวิเคราะห์เอกสารได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง");
  }
};
