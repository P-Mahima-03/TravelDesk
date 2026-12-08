import {useState} from 'react';
export default function ItemForm({onAdd}){const [name,setName]=useState('');return <form onSubmit={e=>{e.preventDefault();if(name.trim()){onAdd(name.trim());setName('');}}}><label>Item <input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><button>Add item</button></form>;}
