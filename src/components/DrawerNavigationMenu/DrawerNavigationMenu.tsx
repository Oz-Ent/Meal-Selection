import Modal from "../Modal/Modal"

interface IDrawerNavigationMenuItems{
    title: string
    isOpen: boolean
    onClose?: () => void
    description: string
    icon: React.ReactNode
    children: React.ReactNode
}
export default function DrawerNavigationMenu({title, isOpen, onClose = () => {}, description,icon,children}:IDrawerNavigationMenuItems){
    return(
        <Modal variant="bottom" isOpen={isOpen} onClose={onClose}>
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
