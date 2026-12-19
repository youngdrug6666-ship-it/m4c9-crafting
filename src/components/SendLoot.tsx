import {useNavigate} from 'react-router-dom';
import {finderBasket} from '../player/finderBasket';
import type {OperationRecord} from '../types/catalog';

export default function SendLoot({operation,source}:{operation:OperationRecord;source:string}){
 const navigate=useNavigate();
 if(!operation.changes.some(c=>c.quantity>0))return null;
 return <button type="button" className="quiet-button" onClick={()=>{
  finderBasket.add(operation,source);
  navigate('/finder');
 }}>В подбор крафта</button>;
}
