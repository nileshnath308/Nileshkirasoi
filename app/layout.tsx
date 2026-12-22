import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={
  title:"Nilesh Ki Rasoi | Vegetarian Home Kitchen in Ahmedabad",
  description:"Explore homemade vegetarian Maggi, slices and maska buns from Nilesh Ki Rasoi. Home delivery in Ahmedabad, subject to area confirmation.",
  icons:{icon:"/assets/mark.svg"},
};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="en-IN"><body>{children}</body></html>
}
