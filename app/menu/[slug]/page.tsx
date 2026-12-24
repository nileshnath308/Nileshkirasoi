import {MenuPage,menuMetadata} from '../../storefront';

type Props={params:Promise<{slug:string}>};
export const dynamic='force-dynamic';
export async function generateMetadata({params}:Props){return menuMetadata((await params).slug)}
export default async function CategoryPage({params}:Props){return <MenuPage slug={(await params).slug}/>}
