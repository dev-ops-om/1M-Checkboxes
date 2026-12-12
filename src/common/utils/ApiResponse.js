export default class ApiResponse{
    static ok(res,message='Success',data=null){
        return res.status(200).json({sucees:true,message,data});
    }

    static created(res,message='Created',data=null){
        return res.status(201).json({sucees:true,message,data});
    }
}
