import Modal from "../Modal/Modal"

interface IDrawerNavigationMenuItems{
    title: string
    isOpen: boolean
    description: string
    icon: React.ReactNode
    children: React.ReactNode
}
export default function DrawerNavigationMenu({title, isOpen, description,icon,children}:IDrawerNavigationMenuItems){
    return(
        <Modal variant="bottom" isOpen={isOpen}>
            <div className="flex flex-col ">
            
            {icon}
            <div className="flex flex-fol items-start">
            <h4>{title}</h4>
            <span>{description}</span>    
            </div>

            <div>
            {children}
            </div>
            </div>
        </Modal>
    )

}
