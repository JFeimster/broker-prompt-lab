import type { Variable } from '../lib/registry';
import { validValue } from '../lib/assemble';
export function VariableField({variable:v,value,onChange}:{variable:Variable;value:string;onChange:(value:string)=>void}) {
  const invalid=Boolean(value.trim())&&!validValue(v,value.trim());
  const common={ 'aria-invalid':invalid, 'aria-required':v.required };
  let selected:string[]=[];
  if(v.type==='multiselect'){try{const x:unknown=JSON.parse(value);if(Array.isArray(x)) selected=x.filter(y=>typeof y==='string');}catch{/* no selection */}}
  return <label className="input-group workstation-field"><span>{v.label} {v.required?'(required)':'(optional)'}</span>
  {v.type==='textarea'?<textarea {...common} rows={3} placeholder={v.placeholder} value={value} onChange={e=>onChange(e.target.value)}/>:
    v.type==='select'||v.type==='boolean'?<select {...common} value={value} onChange={e=>onChange(e.target.value)}><option value="">Select an option</option>{(v.type==='boolean'?['true','false']:v.options||[]).map(option=><option key={option} value={option}>{option}</option>)}</select>:
    v.type==='multiselect'?<select {...common} multiple value={selected} onChange={e=>onChange(e.currentTarget.selectedOptions.length?JSON.stringify(Array.from(e.currentTarget.selectedOptions,o=>o.value)):'')}>{(v.options||[]).map(option=><option key={option} value={option}>{option}</option>)}</select>:
    <input {...common} type={v.type==='date'?'date':v.type==='url'?'url':'text'} inputMode={v.type==='number'||v.type==='currency'?'decimal':undefined} placeholder={v.placeholder} value={value} onChange={e=>onChange(e.target.value)}/>}
    {invalid&&<small>Enter a valid {v.type} value.</small>}
  </label>;
}
