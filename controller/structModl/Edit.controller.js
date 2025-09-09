sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base",
	"../modules/DataTracking",
	'sap/base/util/deepExtend'
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base, DataTracking, deepExtend) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.structModl.Edit", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return {
				entityDetail: oController.getView().getModel("createEditModel").getProperty("/r3tableData"),
				projectDetail: oController.getView().getModel("editStructModel").getProperty("/"),
				entityDetailTemp: oController.getView().getModel("createEditModel").getProperty("/r3TableEditData")
			}
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},


		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "filterModel"); // Combobox data

			this.getOwnerComponent().getRouter().getRoute("StructModl-edit").attachPatternMatched(this.onObjectMatched, this);

			this.oR3Table = this.byId("r3Table");
			this.oR3TableViewTemplate = this.oR3Table.getBindingInfo("items").template;
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
		},
		onObjectMatched: function (oEvent) {
			this.getView().setModel(new JSONModel(), "editStructModel");
			this.getView().setModel(new JSONModel(), "selectionModel"); // Contain selected data
			this.getView().setModel(new JSONModel({
				r3tableData: [] // This data will be the main data for saving, editing
			}), "createEditModel"); // Storing create, edit data

			var oArg = oEvent.getParameter("arguments");
			var sMode = "create"; // Default mode

			if (oArg && oArg["?query"] && oArg["?query"].mode) {
				sMode = oArg["?query"].mode;
			}
			
			this.getModel("selectionModel").setProperty("/structMasterQueryParams", oArg["?query"]);
			
			var data = [
				{Name: "", Sap: "Operating Concern", R3: "", S4: ""},
				{Name: "", Sap: "Controlling Area", R3: "", S4: ""},
				{Name: "Profit Center:GB,RG or Service Area", Sap: "Profit Center standard hierarchy", R3: "", S4: ""},
				{Name: "Cost Center:GB,RG or Service Area ", Sap: "Cost Center Standard hierarchy", R3: "", S4: ""}
				];
			var oModel = new JSONModel(data);
			this.getView().setModel(oModel, "rbTab"); 
			
			if (sMode === "edit") {
				var sUid = null,
				    sUb = null;
				if (oArg && oArg["?query"] && oArg["?query"].uid) {
					sUid = oArg["?query"].uid;
					sUb = oArg["?query"].ub;
				} else {
					this.onEditBack();
				}

				this.setBusy(true);
				Promise.allSettled([
					this.initEditMode(sUid),
					this.fillStructConfig(sUb),				
					this.fillUb(),
					this.fillGb(),
					this.fillSrcSycCb(),
					this.fillDesSysCb()
				]).finally(() => {
					this.setBusy(false);
				})
			} else {
				this.getModel("selectionModel").setProperty("/pageMode", sMode);
				this.r3Table.reset.call(this);
				this.byId("pgRollOutDetails").setTitle("Create Structure Model");

				this.setBusy(true);
				Promise.allSettled([
					this.fillStructConfig(""),
					this.fillUb(),
					this.fillGb(),
					this.fillSrcSycCb(),
					this.fillDesSysCb()
				]).finally(() => {
					this.setBusy(false);
				})
			}

		},
		onEditBack: function () {
			this.navTo("StructModl", "selection");
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			var bIsChanged = this.checkIfWorkingDataChanged(this.getView().getModel("editStructModel").getProperty("/"));
			var message = bIsChanged ? "Discard this draft?" : "Do you want to leave this page";
			sap.m.MessageBox.show(message, { //error msg box pop up//
				icon: sap.m.MessageBox.Icon.WARNING,
				title: "Warning",
				actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
				onClose: function (oAction) {
					if (oAction === "OK") {
						if (editCancle === "edit") {
							that.onEditBack();
						} else {
							that.onEditBack();
						}
					}
					return true;
				}

			});
		},
		onR3TableItemPress: function (oEvent){
			var obj = oEvent.getSource().getBindingContext("createEditModel").getObject();
			this.getModel("globalDisplayModel").setProperty("/proj", obj);
			this.navTo("ProjectMaster", "furth", {
				mode: "edit",
				country: obj.Country,
			});		
		},
		
		fillPlantType: function () {
			return this.getService().getAllPlanType().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/PlantTypeList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		
		fillVertical: function () {
			return this.getService().getAllVertical().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/VerticalList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},

		

		refreshEdit: function (){
			let sUid = 	this.getModel("selectionModel").getProperty("/structMasterQueryParams/uid");
			return this.getService().getAllStructModels().then(
				function (aData) {
					aData = aData.filter((oItem) => oItem.Uuid === sUid).reverse();
					if (aData.length <= 0) {
						this.onEditBack();
					} else {
						let selObj = aData[0];
						this.setCurrentSelectedStrucMaster(selObj);
						this.getService().getStructDet(selObj).then(
							function (sData) {
								this.getView().getModel("createEditModel").setProperty("/r3tableData", sData);
							}.bind(this),
							function (oError) {}.bind(this)
						);
						this.r3Table.reset.call(this);
						this.dataTracking.setBeforeChangePoint(this);
					}
				}.bind(this),
				function (oError) {
					this.onEditBack();
				}.bind(this)
			);
		},

		initEditMode: function (sUid) {
			this.byId("pgRollOutDetails").setTitle("Edit Structure Model");
			this.getModel("selectionModel").setProperty("/structMasterQueryParams/uid", sUid);
			this.getModel("selectionModel").setProperty("/pageMode", "edit");
			this.refreshEdit();
			
		},

		setCurrentSelectedStrucMaster: function (oStrucMaster){
			this.getView().getModel("editStructModel").setProperty("/", oStrucMaster);
		},

		getCurrentSelectedStrucMaster: function (){
			// Current selected structMaster
			return this.getView().getModel("editStructModel").getProperty("/");
		},

		fillTemplateCb: function () {
			return this.getService().getAllProjectTemplate().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/TemplateList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillShirtSizeCb: function () {
			return this.getService().getAllShirtSize().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/ShirtsizeList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillSrcSycCb: function () {
			return this.getService().getAllSourceSystem().then(
				function (aData) {
					this.getView().getModel("createEditModel").setProperty("/SrcsysList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillDesSysCb: function () {
			return this.getService().getAllDesSystem().then(
				function (aData) {
					this.getView().getModel("createEditModel").setProperty("/DessysList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},


		saveStructMaster: function (oEvent){
			let oData = this.getCurrentSelectedStrucMaster();
			if (this.getModel("selectionModel").getProperty("/pageMode") === "create") {
				return this.getService().createStructMaster(this.mapper.structMasterRow2Payload.call(this, oData)).then(function (oStrucMaster){
					this.setCurrentSelectedStrucMaster(oStrucMaster);
					return oStrucMaster;
				}.bind(this));
			} else {
				return this.getService().updateStructMaster(this.mapper.structMasterRow2Payload.call(this, oData))
			}
		},

		projectInfoForm: {
			onSaveBtnPress: function (oEvent) {
				let oData = this.getCurrentSelectedStrucMaster();
				return this.getService().updateStructMaster(this.mapper.structMasterRow2Payload.call(this, oData)).then(
						function (aData) {
							sap.m.MessageBox.show("Record Updated Successfully!", {
							icon: sap.m.MessageBox.Icon.SUCCESS,
							title: "Success"
						});
						}.bind(this),
						function (oError) {}.bind(this)
					);
			}
		},
		
		r3Table: {
			mode: "view", // view, create, edit
			onEditBtnPress: function (oEvent) {
				this.oR3Table.getSelectedContexts()[0].getObject().enableEdit = true;
				let aEditData = deepExtend([], this.getView().getModel("createEditModel").getProperty("/r3tableData"))
				delete this.oR3Table.getSelectedContexts()[0].getObject().enableEdit;
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", aEditData);

				this.r3Table.setMergeDuplicateMode.call(this, false);

				this.oR3Table.bindItems({
					path: "createEditModel>/r3TableEditData",
					template: this.r3Table.getEditTemplate(),
					//templateShareable: true
				});

				this.r3Table.mode = "edit";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
			},

			onAddBtnPress: function () {
				let aEditData = deepExtend([], this.getView().getModel("createEditModel").getProperty("/r3tableData"))
				aEditData.push({
					enableEdit: true,
					Rowno: (aEditData.length - 1).toString()
				});
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", aEditData)

				this.oR3Table.bindItems({
					path: "createEditModel>/r3TableEditData",
					template: this.r3Table.getEditTemplate(),
					//templateShareable: true
				});

				this.r3Table.mode = "create";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
			},

			onSaveBtnPress: function () {
				let that = this;
				let msg = "";
				// The Struct Master may change after update
				// Must save Struct Master first then save Struct Detail
				that.setBusy(true);
				that.saveStructMaster().then(()=>{
					let oStrucMaster = this.getCurrentSelectedStrucMaster();
					let sKey = this.getOwnerComponent().getModel("Structure").createKey("StructureMaster", oStrucMaster);
					if (that.r3Table.mode === "create") {
						let aStrucDetail = that.getView().getModel("createEditModel").getProperty("/r3TableEditData").filter((oData) => oData.enableEdit === true);
						let aPromiseSaveStructDetail = aStrucDetail.map((oStrucDetail)=> {
							delete oStrucDetail.enableEdit;
						
							return that.getService().createStrucDetail(sKey, this.mapper.structDetailRow2Payload.call(this, oStrucDetail));
						});

						msg = "Created";
						
						return Promise.all(aPromiseSaveStructDetail);
						
					} else {
						let aStrucDetail = that.getView().getModel("createEditModel").getProperty("/r3TableEditData").filter((oData) => oData.enableEdit === true);
						let aPromiseSaveStructDetail = aStrucDetail.map((oStrucDetail)=> {
							delete oStrucDetail.enableEdit;
						
							return that.getService().updateStructDetail(that.mapper.structDetailRow2Payload.call(this, oStrucDetail));
						});
						
						msg = "Updated";

						return Promise.all(aPromiseSaveStructDetail);
					}
				
				})
				.then(()=>{
					sap.m.MessageBox.show("Record " + msg + " Successfully!", {
						icon: sap.m.MessageBox.Icon.SUCCESS,
						title: "Success"
					});
				})
				.catch((oError) => {
					sap.m.MessageBox.show(oError.message, {
						icon: sap.m.MessageBox.Icon.ERROR,
						title: "Error !"
					});
				})
				.finally(()=>{
					that.setBusy(false);
					if (that.getModel("selectionModel").getProperty("/pageMode") === "create"){
						this.initEditMode(this.getCurrentSelectedStrucMaster().Uuid);
					} else {
						this.refreshEdit();
					}
				})
			},

			onDeleteBtnPress: function () {
				let that = this;
				sap.m.MessageBox.warning("Do you want to delete this record", {
					actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
					emphasizedAction: sap.m.MessageBox.Action.OK,
					onClose: function (sAction) {
						if (sAction === sap.m.MessageBox.Action.OK) {

							let oDeleteData = that.oR3Table.getSelectedContexts()[0].getObject();
							that.setBusy(true);
							that.getService().deleteStrucDetail(oDeleteData).then((oRes) => {
								sap.m.MessageBox.success("Deletion successful");
							}).catch((oError) => {
								sap.m.MessageBox.error("Deletion failed");
							}).finally(() => {
								that.refreshEdit();
								that.setBusy(false);
							});
						}
					}
				});
			},

			onCancelBtnPress: function () {
				this.r3Table.reset.call(this);
			},

			reset: function () {
				this.r3Table.mode = "view";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", []);

				//this.r3Table.setMergeDuplicateMode.call(this, true);
				this.oR3Table.bindItems({
					path: "createEditModel>/r3tableData",
					template: this.oR3TableViewTemplate,
					//templateShareable: true
				});
			},

			setMergeDuplicateMode: function (bBoolean) {
				for (let oColumn of this.oR3Table.getColumns().slice(0, 5)) {
					oColumn.setMergeDuplicates(bBoolean);
				}

				if (bBoolean) {
					this.oR3Table.setMode(sap.m.ListMode.SingleSelectLeft);
				} else {
					this.oR3Table.setMode(sap.m.ListMode.None);
				}
			},

			getEditTemplate: function () {
				return new sap.m.ColumnListItem({
					cells: [
						new sap.m.Input({
							value: "{createEditModel>R3personalarea}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>S4personalarea}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>R3purchaseorg}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}), new sap.m.Input({
							value: "{createEditModel>S4purchaseorg}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}), new sap.m.Input({
							value: "{createEditModel>R3salesorg}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>S4salesorg}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>R3division}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>S4division}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>R3distributionchannel}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>S4distributionchannel}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>R3salesorg}, {createEditModel>R3division}, {createEditModel>R3distributionchannel}",
							enabled: false
						}),
						new sap.m.Input({
							value: "{createEditModel>S4salesarea}, {createEditModel>S4division}, {createEditModel>S4distributionchannel}",
							enabled: false
						})
					]
				});
			}
		},

	
	
		mapper: {
			structDetailRow2Payload: function (oStructDetailRowData){
				return oStructDetailRowData;
			},

			structMasterRow2Payload: function (oStructMasterRowData){
				return {
					...this.mapper.getDefaultStructMasterPayload(),
					...oStructMasterRowData
				}
			},

			getDefaultStructMasterPayload: function () {
				return {
					"Ub" : "",
					"Gb" : "",
					"Region" : "",
					"Country" : "",
					"Legal" : "",
					"R3cocode" : "",
					"S4cocode" : "",
					"S4plant" : "",
					"R3plant" : "",
					"R3orgunit" : "",
					"R3bwn" : "",
					"R3sapsystem" : "",
					"R3costcenter" : "",
					"S4orgunit" : "",
					"S4bwn" : "",
					"S4sapsystem" : "",
					"S4costcenter" : "",
					"Link" : "",
					"Comments" : "",
					"Assigned" : "N"
				}
			},

			getDefaultStructDetailPayload: function () {
				return {
					"Ub" : "",
					"Gb" : "",
					"Region" : "",
					"Country" : "",
					"Legal" : "",
					"R3cocode" : "",
					"S4cocode" : "",
					"S4plant" : "",
					"R3plant" : "",
					"Syuuid" : "",
					"Rowno": "",
					"R3personalarea": "",
					"S4personalarea": "",
					"R3purchaseorg": "",
					"S4purchaseorg": "",
					"R3salesorg": "",
					"R3division": "",
					"R3distributionchannel": "",
					//"R3salesarea": "",
					"S4salesorg": "",
					"S4division": "",
					"S4distributionchannel": "",
					//"S4salesarea": ""
				}
			},
		},

		validatePayload: function (aPayload) {
			let aRequiredProperty = ["Ub", "Gb", "Region", "Country",
				"Legal"
			];

			for (let oPayload of aPayload) {
				for (let sProperty of aRequiredProperty) {
					if (!oPayload[sProperty]) {
						throw new Error("Please fill all mandatory fields");
					}
				}
			}

			if (!aPayload || aPayload.length === 0) {
				throw new Error("Please create some value in R3 table");
			}
		},
		fillStructConfig: function (Ub) {
			return this.getService().getStructConfig(Ub).then(
				function (aData) {
					this.processConfigData(aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		processConfigData: function(confData){
			var tabData = this.getView().getModel("rbTab").getData();
			tabData[0].S4 = confData[0].Opconcern;
			tabData[1].S4 = confData[0].Coarea;
			tabData[2].S4 = confData[0].Pcstandard;
			tabData[3].S4 = confData[0].Csstandard;
			this.getView().getModel("rbTab").refresh();
		},
		fillUb: function () {
			this.getService().getAllProjectTemplate().then(
				function (aData) {
					this._promoteBbm(aData);
					this.getView().getModel("createEditModel").setProperty("/BmsList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		_promoteBbm: function(aData){
			for (let i=0; i < aData.length; i++) {
		        if (aData[i].Template.includes('BBM')) {
		            let a = aData.splice(i,1);   // removes BBM
		            aData.unshift(a[0]);         // adds BBM back to top
		            break;
		        }
		    }
		},
		fillGb: function () {
			this.getService().getAllStructGbs().then(
				function (aData) {
					this.getView().getModel("createEditModel").setProperty("/GbsList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		}
	});

});